import test from "node:test";
import assert from "node:assert/strict";
import { searchEvidence, searchEvidenceDetailed } from "./client";

const originalFetch = globalThis.fetch;
const originalSecret = process.env.ZHIHU_ACCESS_SECRET;

function restore() {
  globalThis.fetch = originalFetch;
  if (originalSecret === undefined) {
    delete process.env.ZHIHU_ACCESS_SECRET;
  } else {
    process.env.ZHIHU_ACCESS_SECRET = originalSecret;
  }
}

test("未配置 Access Secret 时直接返回 mock，不发起请求", async () => {
  delete process.env.ZHIHU_ACCESS_SECRET;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    throw new Error("should not fetch");
  };
  try {
    const evidence = await searchEvidence("jp", ["医疗功效"]);
    assert.ok(evidence.length >= 1);
    assert.equal(calls, 0);
  } finally {
    restore();
  }
});

test("依据来源诚实标注：无密钥 mock、双边成功 live、单边回落 partial", async () => {
  delete process.env.ZHIHU_ACCESS_SECRET;
  const noKey = await searchEvidenceDetailed("jp", ["医疗功效"]);
  assert.equal(noKey.source, "mock");

  process.env.ZHIHU_ACCESS_SECRET = "test-secret";
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.includes("zhihu_search")) {
      return Response.json({ Code: 0, Data: { Items: [{ Title: "知乎真实依据", Url: "https://www.zhihu.com/question/9" }] } });
    }
    return Response.json({ Code: 0, Data: { Items: [{ Title: "全网真实依据", Url: "https://example.com/9" }] } });
  };
  const live = await searchEvidenceDetailed("jp", ["医疗功效"]);
  assert.equal(live.source, "live");

  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.includes("zhihu_search")) {
      return Response.json({ Code: 0, Data: { Items: [{ Title: "知乎真实依据", Url: "https://www.zhihu.com/question/10" }] } });
    }
    return Response.json({ Code: 30002, Message: "quota exhausted" });
  };
  const partial = await searchEvidenceDetailed("jp", ["医疗功效"]);
  assert.equal(partial.source, "partial");
  assert.ok(partial.items.every((item) => item.url.includes("zhihu.com")));

  restore();
});

test("实时查询只拼接调用方给出的窄关键词，不追加宽泛合规词", async () => {
  process.env.ZHIHU_ACCESS_SECRET = "test-secret";
  const queries: string[] = [];
  globalThis.fetch = async (input) => {
    queries.push(new URL(String(input)).searchParams.get("Query") ?? "");
    return Response.json({ Code: 0, Data: { Items: [] } });
  };
  try {
    await searchEvidenceDetailed("jp", ["药机法", "效果词"]);
    assert.deepEqual(queries, ["日本 药机法 效果词", "日本 药机法 效果词"]);
  } finally {
    restore();
  }
});

test("没有窄关键词时不发起实时请求，直接回落 mock", async () => {
  process.env.ZHIHU_ACCESS_SECRET = "test-secret";
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    return Response.json({ Code: 0, Data: { Items: [] } });
  };
  try {
    const result = await searchEvidenceDetailed("jp", []);
    assert.equal(calls, 0);
    assert.equal(result.source, "mock");
    assert.ok(result.items.length >= 1);
  } finally {
    restore();
  }
});

test("配置 Access Secret 后并行调用知乎与全网搜索并映射来源", async () => {
  process.env.ZHIHU_ACCESS_SECRET = "test-secret";
  const urls: string[] = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    urls.push(url);
    if (url.includes("zhihu_search")) {
      return Response.json({
        Code: 0,
        Data: {
          Items: [{
            Title: "日本化妆品广告合规",
            Url: "https://www.zhihu.com/question/1",
            AuthorName: "测试作者",
          }],
        },
      });
    }
    return Response.json({
      Code: 0,
      Data: {
        Items: [{
          Title: "日本广告法规说明",
          Url: "https://example.com/law",
          AuthorName: "公开资料",
        }],
      },
    });
  };
  try {
    const evidence = await searchEvidence("jp", ["[医疗功效] 化妆品宣称治愈"]);
    assert.equal(urls.length, 2);
    assert.ok(urls.some((url) => url.includes("zhihu_search")));
    assert.ok(urls.some((url) => url.includes("global_search")));
    assert.ok(evidence.some((item) => item.via === "zhihu" && item.author === "测试作者"));
    assert.ok(evidence.some((item) => item.via === "web" && item.url === "https://example.com/law"));
  } finally {
    restore();
  }
});

test("内置与实时依据都带稳定 id，实时编号按来源独立递增", async () => {
  delete process.env.ZHIHU_ACCESS_SECRET;
  const mock = await searchEvidenceDetailed("jp", ["医疗功效"]);
  assert.ok(mock.items.every((item) => /^ev-builtin-/.test(item.id)));
  assert.equal(new Set(mock.items.map((item) => item.id)).size, mock.items.length);

  process.env.ZHIHU_ACCESS_SECRET = "test-secret";
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.includes("zhihu_search")) {
      return Response.json({ Code: 0, Data: { Items: [
        { Title: "知乎依据一", Url: "https://www.zhihu.com/question/101" },
        { Title: "知乎依据二", Url: "https://www.zhihu.com/question/102" },
      ] } });
    }
    return Response.json({ Code: 0, Data: { Items: [
      { Title: "全网依据一", Url: "https://example.com/101" },
    ] } });
  };
  try {
    const live = await searchEvidenceDetailed("jp", ["医疗功效"]);
    assert.deepEqual(
      live.items.filter((item) => item.via === "zhihu").map((item) => item.id),
      ["ev-live-zhihu-1", "ev-live-zhihu-2"],
    );
    assert.deepEqual(
      live.items.filter((item) => item.via === "web").map((item) => item.id),
      ["ev-live-web-1"],
    );
  } finally {
    restore();
  }
});

test("知乎 API 业务失败时回落 mock", async () => {
  process.env.ZHIHU_ACCESS_SECRET = "test-secret";
  globalThis.fetch = async () => Response.json({ Code: 20001, Message: "auth failed" });
  try {
    const evidence = await searchEvidence("kr", ["名人关联"]);
    assert.ok(evidence.length >= 1);
    assert.ok(evidence.every((item) => item.url.includes("zhihu.com/search")));
  } finally {
    restore();
  }
});

test("单边失败时按来源分别降级", async () => {
  process.env.ZHIHU_ACCESS_SECRET = "test-secret";
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.includes("zhihu_search")) {
      return Response.json({
        Code: 0,
        Data: {
          Items: [{
            Title: "真实知乎依据",
            Url: "https://www.zhihu.com/question/2",
            AuthorName: "真实作者",
          }],
        },
      });
    }
    return Response.json({ Code: 30002, Message: "quota exhausted" });
  };
  try {
    const evidence = await searchEvidence("jp", ["医疗功效"]);
    assert.ok(evidence.some((item) => item.via === "zhihu" && item.url === "https://www.zhihu.com/question/2"));
    assert.ok(evidence.some((item) => item.via === "web" && item.url.includes("zhihu.com/search")));
  } finally {
    restore();
  }
});
