import test from "node:test";
import assert from "node:assert/strict";
import { inspectCopy, parseLlmReport, rulesFallback } from "./inspect";
import { samples } from "../data/samples";
import { runSignals } from "./signals";
import type { Evidence, InspectRequest, Risk } from "./types";

// 测试环境确保无 key：验证的是「无 LLM / 知乎 API 也能完整体验」
delete process.env.LLM_API_KEY;
delete process.env.ZHIHU_ACCESS_SECRET;

test("sampleId 且市场平台一致时走 demo 预烘焙", async () => {
  const sample = samples[0];
  const report = await inspectCopy({
    text: sample.text,
    market: sample.defaultMarket,
    platform: sample.defaultPlatform,
    sampleId: sample.id,
  });
  assert.equal(report.engine, "demo");
  assert.equal(report.verdict, sample.bakedReport.verdict);
  assert.ok(report.risks.length >= 1);
  assert.ok(report.rewrite.length > 0);
  assertEvidenceSubset(report);
});

test("demo 文本只允许首尾空白差异", async () => {
  const sample = samples[0];
  const report = await inspectCopy({
    text: `  ${sample.text}  `,
    market: sample.defaultMarket,
    platform: sample.defaultPlatform,
    sampleId: sample.id,
  });
  assert.equal(report.engine, "demo");
  assertEvidenceSubset(report);
});

test("全部 10 条样本都能产出 demo 报告", async () => {
  for (const sample of samples) {
    const report = await inspectCopy({
      text: sample.text,
      market: sample.defaultMarket,
      platform: sample.defaultPlatform,
      sampleId: sample.id,
    });
    assert.equal(report.engine, "demo", `${sample.id} 应为 demo`);
    assert.ok(report.evidence.length >= 1);
    assertEvidenceSubset(report);
  }
});

test("放行样本走 demo 且不带雷点", async () => {
  const sample = samples.find((s) => s.bakedReport.verdict === "clear")!;
  const report = await inspectCopy({
    text: sample.text,
    market: sample.defaultMarket,
    platform: sample.defaultPlatform,
    sampleId: sample.id,
  });
  assert.equal(report.engine, "demo");
  assert.equal(report.verdict, "clear");
  assert.equal(report.risks.length, 0);
  assert.ok(report.rewrite.length > 0);
});

test("sampleId 对应文案被改动时不再使用预烘焙", async () => {
  const sample = samples[0];
  const report = await inspectCopy({
    text: `${sample.text} 额外补充一句。`,
    market: sample.defaultMarket,
    platform: sample.defaultPlatform,
    sampleId: sample.id,
  });
  assert.equal(report.engine, "rules");
});

test("demo 不把 100% 与 100、#PR 与 PR 视为同一文本", async () => {
  const percentSample = samples.find((sample) => sample.text.includes("100%"))!;
  const percentReport = await inspectCopy({
    text: percentSample.text.replace("100%", "100"),
    market: percentSample.defaultMarket,
    platform: percentSample.defaultPlatform,
    sampleId: percentSample.id,
  });
  assert.equal(percentReport.engine, "rules");

  const prSample = samples.find((sample) => sample.text.includes("#PR"))!;
  const prReport = await inspectCopy({
    text: prSample.text.replace("#PR", "PR"),
    market: prSample.defaultMarket,
    platform: prSample.defaultPlatform,
    sampleId: prSample.id,
  });
  assert.equal(prReport.engine, "rules");
});

test("demo 必须同时匹配有效 sampleId、市场与平台", async () => {
  const sample = samples[0];
  const noSampleId = await inspectCopy({
    text: sample.text,
    market: sample.defaultMarket,
    platform: sample.defaultPlatform,
  });
  assert.equal(noSampleId.engine, "rules");

  const wrongPlatform = await inspectCopy({
    text: sample.text,
    market: sample.defaultMarket,
    platform: sample.defaultPlatform === "x" ? "brand" : "x",
    sampleId: sample.id,
  });
  assert.equal(wrongPlatform.engine, "rules");

  const wrongSampleId = await inspectCopy({
    text: sample.text,
    market: sample.defaultMarket,
    platform: sample.defaultPlatform,
    sampleId: "not-exist",
  });
  assert.equal(wrongSampleId.engine, "rules");
});

test("样本换市场后不再使用预烘焙，落到 rules", async () => {
  const sample = samples.find((s) => s.defaultMarket === "jp")!;
  const report = await inspectCopy({
    text: sample.text,
    market: "sea",
    platform: sample.defaultPlatform,
    sampleId: sample.id,
  });
  assert.equal(report.engine, "rules");
});

test("自粘高风险文案无 key 走 rules 且 risks>=1", async () => {
  const report = await inspectCopy({
    text: "100%治愈，立竿见影的神药面膜",
    market: "jp",
    platform: "brand",
  });
  assert.equal(report.engine, "rules");
  assert.ok(report.risks.length >= 1);
  assert.ok(report.rewrite.length > 0);
  assert.equal(report.verdict, "hold");
  assert.ok(report.toneTips.length >= 2);
});

test("规则模式给的是可执行修改清单，不冒充定稿也不暴露 LLM 配置术语", async () => {
  const report = await inspectCopy({
    text: "100%治愈，立竿见影的神药面膜",
    market: "jp",
    platform: "brand",
  });
  assert.equal(report.engine, "rules");
  assert.match(report.rewrite, /【修改清单】/);
  assert.doesNotMatch(report.rewrite, /未配置 LLM|规则层|规则改写清单/);
});

test("demo 分支保留预烘焙证据并固定 evidenceSource=mock", async () => {
  const originalFetch = globalThis.fetch;
  const sample = samples[0];
  process.env.ZHIHU_ACCESS_SECRET = "test-secret";
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.includes("zhihu_search")) {
      return Response.json({ Code: 0, Data: { Items: [{ Title: "真实知乎依据", Url: "https://www.zhihu.com/question/99" }] } });
    }
    return Response.json({ Code: 0, Data: { Items: [{ Title: "真实全网依据", Url: "https://example.com/99" }] } });
  };
  try {
    const report = await inspectCopy({
      text: sample.text,
      market: sample.defaultMarket,
      platform: sample.defaultPlatform,
      sampleId: sample.id,
    });
    assert.equal(report.engine, "demo");
    assert.equal(report.evidenceSource, "mock");
    assert.deepEqual(report.evidence, sample.bakedReport.evidence);
    assert.ok(!report.evidence.some((item) => item.url.includes("question/99")));
    assertEvidenceSubset(report);
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.ZHIHU_ACCESS_SECRET;
  }
});

test("无 key 时报告如实标注依据来源为内置示例（mock）", async () => {
  const rules = await inspectCopy({ text: "100%治愈，立竿见影的神药面膜", market: "jp", platform: "brand" });
  assert.equal(rules.evidenceSource, "mock");
  const sample = samples[0];
  const demo = await inspectCopy({
    text: sample.text,
    market: sample.defaultMarket,
    platform: sample.defaultPlatform,
    sampleId: sample.id,
  });
  assert.equal(demo.engine, "demo");
  assert.equal(demo.evidenceSource, "mock");
});

test("干净文案走 rules 并放行", async () => {
  const report = await inspectCopy({
    text: "这支保湿精华含 5% 神经酰胺，适合干燥季节的日常护理，使用感受因人而异。",
    market: "jp",
    platform: "x",
  });
  assert.equal(report.engine, "rules");
  assert.equal(report.verdict, "clear");
  assert.equal(report.risks.length, 0);
});

test("空文案抛 empty_text", async () => {
  await assert.rejects(
    () => inspectCopy({ text: "   ", market: "kr", platform: "x" }),
    /empty_text/,
  );
});

test("engine 取值只能是 live|demo|rules", async () => {
  const report = await inspectCopy({
    text: "像礼拜一样膜拜这款神器",
    market: "sea",
    platform: "community",
  });
  assert.ok(["live", "demo", "rules"].includes(report.engine));
});

test("rulesFallback 按最高严重度定级", () => {
  const req: InspectRequest = { text: "x", market: "kr", platform: "x" };
  const high = rulesFallback("稳赚不赔", req, runSignals("稳赚不赔", "kr"), []);
  assert.equal(high.verdict, "hold");
  const none = rulesFallback("今天天气不错", req, [], []);
  assert.equal(none.verdict, "clear");
});

test("rulesFallback 只关联关键词匹配的证据，无匹配时为空数组", () => {
  const text = "100%治愈，全球第一，赶紧买";
  const req: InspectRequest = { text, market: "jp", platform: "tiktok" };
  const report = rulesFallback(text, req, runSignals(text, "jp"), linkedEvidence);
  for (const risk of report.risks) {
    assert.deepEqual(risk.evidenceIds, expectedRuleEvidenceIds(risk), risk.id);
  }
  assertEvidenceSubset(report);

  const privacy = rulesFallback(
    "加微信",
    req,
    runSignals("加微信", "jp"),
    linkedEvidence,
  );
  assert.deepEqual(privacy.risks[0].evidenceIds, []);
});

test("实时证据检索只使用显式映射的窄关键词", async () => {
  const originalFetch = globalThis.fetch;
  const queries: string[] = [];
  process.env.ZHIHU_ACCESS_SECRET = "test-secret";
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    queries.push(url.searchParams.get("Query") ?? "");
    return Response.json({
      Code: 0,
      Data: { Items: [{ Title: "实时依据", Url: "https://example.com/live" }] },
    });
  };
  try {
    await inspectCopy({
      text: "100%治愈，全球第一，赶紧买",
      market: "jp",
      platform: "tiktok",
    });
    assert.equal(queries.length, 2);
    const allowed = new Set([
      "日本", "药机法", "效果词", "景品表示法", "第一", "最强", "消费者", "话术", "催单",
    ]);
    for (const query of queries) {
      assert.match(query, /药机法/);
      assert.match(query, /景品表示法/);
      assert.match(query, /消费者/);
      assert.doesNotMatch(query, /跨境|广告合规|医疗功效|排名断言|敬语与语气|称呼距离/);
      assert.ok(query.split(/\s+/).every((token) => allowed.has(token)), query);
    }
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.ZHIHU_ACCESS_SECRET;
  }
});

test("没有精确证据映射时不发起实时检索", async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  process.env.ZHIHU_ACCESS_SECRET = "test-secret";
  globalThis.fetch = async () => {
    calls += 1;
    return Response.json({ Code: 0, Data: { Items: [] } });
  };
  try {
    const report = await inspectCopy({
      text: "摸头杀安排上",
      market: "sea",
      platform: "community",
    });
    assert.equal(calls, 0);
    assert.equal(report.evidenceSource, "mock");
    assert.deepEqual(report.risks[0].evidenceIds, []);
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.ZHIHU_ACCESS_SECRET;
  }
});

test("parseLlmReport 的规则风险同样只关联匹配证据", () => {
  const text = "100%治愈，全球第一，赶紧买";
  const req: InspectRequest = { text, market: "jp", platform: "tiktok" };
  const report = parseLlmReport(JSON.stringify({
    verdict: "clear",
    summary: "模型结论",
    risks: [],
    rewrite: "日常护理",
    toneTips: [],
  }), text, req, runSignals(text, "jp"), linkedEvidence);
  assert.ok(report);
  for (const risk of report.risks) {
    assert.deepEqual(risk.evidenceIds, expectedRuleEvidenceIds(risk), risk.id);
  }
  assertEvidenceSubset(report);
});

test("parseLlmReport 丢弃不在原文中的 quote，并保留规则高危", () => {
  const text = "本品100%治愈失眠";
  const req: InspectRequest = { text, market: "jp", platform: "brand" };
  const ruleRisks = runSignals(text, "jp");
  const report = parseLlmReport(
    JSON.stringify({
      verdict: "clear",
      summary: "没什么问题",
      risks: [
        { severity: "high", quote: "根本不存在的句子", reason: "编的", fix: "改" },
      ],
      rewrite: "改写后的文案",
      toneTips: ["保持克制"],
    }),
    text,
    req,
    ruleRisks,
    [],
  );
  assert.ok(report);
  assert.equal(report!.engine, "live");
  assert.ok(report!.risks.every((risk) => text.includes(risk.quote)));
  assert.equal(report!.verdict, "hold", "规则高危不得被 LLM 降级为放行");
});

test("parseLlmReport 遇非法 JSON 返回 null", () => {
  const req: InspectRequest = { text: "a", market: "kr", platform: "x" };
  assert.equal(parseLlmReport("not json", "a", req, [], []), null);
});

const inspectEvidence: Evidence[] = [
  {
    id: "ev-live-zhihu-1",
    title: "日本药机法：医疗功效与治愈宣称",
    url: "https://www.zhihu.com/question/1",
    via: "zhihu",
  },
  {
    id: "ev-live-web-1",
    title: "今日汇率与旅行攻略",
    url: "https://example.com/1",
    via: "web",
  },
];

const linkedEvidence: Evidence[] = [
  {
    id: "ev-medical",
    title: "日本药机法：医疗功效与治愈宣称",
    url: "https://example.com/medical",
    via: "zhihu",
  },
  {
    id: "ev-ranking",
    title: "景品表示法：第一与最强类表述的举证要求",
    url: "https://example.com/ranking",
    via: "web",
  },
  {
    id: "ev-tone",
    title: "日本消费者为什么反感催单式带货话术",
    url: "https://example.com/tone",
    via: "zhihu",
  },
  {
    id: "ev-unrelated",
    title: "今日汇率与旅行攻略",
    url: "https://example.com/unrelated",
    via: "web",
  },
];

function expectedRuleEvidenceIds(risk: Risk): string[] {
  if (risk.id === "absolute-claim") return ["ev-ranking"];
  if (risk.id === "medical-efficacy") return ["ev-medical"];
  if (risk.id === "ranking-claim") return ["ev-ranking"];
  if (risk.id === "jp-command-tone") return ["ev-tone"];
  return [];
}

function assertEvidenceSubset(report: { risks: Risk[]; evidence: Evidence[] }): void {
  const evidenceIds = new Set(report.evidence.map((item) => item.id));
  for (const risk of report.risks) {
    for (const id of risk.evidenceIds) {
      assert.ok(evidenceIds.has(id), `${risk.id} 引用了报告外证据 ${id}`);
    }
  }
}

test("parseLlmReport 过滤伪造证据 id 并归一化模型置信度", () => {
  const text = "本品适合日常护理";
  const req: InspectRequest = { text, market: "jp", platform: "x" };
  const report = parseLlmReport(
    JSON.stringify({
      verdict: "clear",
      summary: "可用",
      risks: [{
        severity: "low",
        quote: "本品",
        reason: "[医疗功效] 提示",
        fix: "保留",
        confidence: "83%",
        evidenceIds: ["ev-live-zhihu-1", "ev-made-up", "ev-live-web-1"],
      }],
      rewrite: "本品适合日常护理",
      toneTips: [],
    }),
    text,
    req,
    [],
    inspectEvidence,
  );
  assert.ok(report);
  assert.deepEqual(report.risks[0].evidenceIds, ["ev-live-zhihu-1"]);
  assert.equal(report.risks[0].confidence, 0.83);
  assert.equal(report.confidence, 0.83);
});

test("parseLlmReport 不放行模型随意关联的无关证据", () => {
  const text = "本品适合日常护理";
  const req: InspectRequest = { text, market: "kr", platform: "x" };
  const report = parseLlmReport(
    JSON.stringify({
      verdict: "clear",
      summary: "可用",
      risks: [{
        severity: "low",
        quote: "本品",
        reason: "[社会痛点] 升学焦虑",
        fix: "改为中性描述",
        evidenceIds: ["ev-broad"],
      }],
      rewrite: "本品适合日常护理",
      toneTips: [],
    }),
    text,
    req,
    [],
    [{ id: "ev-broad", title: "广告焦虑禁忌宗教", url: "https://example.com/broad", via: "web" }],
  );
  assert.ok(report);
  assert.deepEqual(report.risks[0].evidenceIds, []);
});

test("同一 quote 合并时规则字段优先，严重度取更高值", () => {
  const text = "本品100%治愈";
  const req: InspectRequest = { text, market: "jp", platform: "brand" };
  const ruleRisk: Risk = {
    id: "medical-efficacy",
    severity: "medium",
    confidence: 0.8,
    quote: "本品100%治愈",
    reason: "[医疗功效] 规则理由",
    fix: "规则改法",
    marketTag: "jp",
    evidenceIds: ["ev-live-zhihu-1"],
  };
  const report = parseLlmReport(
    JSON.stringify({
      verdict: "clear",
      summary: "模型结论",
      risks: [{
        severity: "high",
        quote: "本品100%治愈",
        reason: "模型理由",
        fix: "模型改法",
        confidence: 0.99,
        evidenceIds: ["ev-live-web-1"],
      }],
      rewrite: "日常护理",
      toneTips: [],
    }),
    text,
    req,
    [ruleRisk],
    inspectEvidence,
  );
  assert.ok(report);
  assert.equal(report.risks.length, 1);
  assert.equal(report.risks[0].id, "medical-efficacy");
  assert.equal(report.risks[0].severity, "high");
  assert.equal(report.risks[0].reason, "[医疗功效] 规则理由");
  assert.equal(report.risks[0].fix, "规则改法");
  assert.deepEqual(report.risks[0].evidenceIds, ["ev-live-zhihu-1"]);
  assert.equal(report.verdict, "hold");
});

test("verdict 不能低于合并后雷点计算出的严重度", () => {
  const text = "本品适合日常护理";
  const req: InspectRequest = { text, market: "kr", platform: "x" };
  const report = parseLlmReport(
    JSON.stringify({
      verdict: "clear",
      summary: "模型认为可放行",
      risks: [{ severity: "medium", quote: "本品", reason: "需补检", fix: "调整" }],
      rewrite: "本品适合日常护理",
      toneTips: [],
    }),
    text,
    req,
    [],
    [],
  );
  assert.ok(report);
  assert.equal(report.verdict, "recheck");
});

test("parseLlmReport 拒绝新增原文事实的实时改写", () => {
  const text = "一瓶日常保湿精华";
  const req: InspectRequest = { text, market: "jp", platform: "x" };
  const report = parseLlmReport(
    JSON.stringify({
      verdict: "clear",
      summary: "可用",
      risks: [],
      rewrite: "含 5% 烟酰胺，通过 PSE 认证，现货。",
      toneTips: [],
    }),
    text,
    req,
    [],
    [],
  );
  assert.equal(report, null);
});

test("仅日本报告保留有效日文定稿", () => {
  const text = "本品适合日常护理";
  const jpReq: InspectRequest = { text, market: "jp", platform: "x" };
  const raw = JSON.stringify({
    verdict: "clear",
    summary: "可用",
    risks: [],
    rewrite: "本品适合日常护理",
    translation: "本品は毎日のケアに適しています。",
    toneTips: [],
  });
  const jp = parseLlmReport(raw, text, jpReq, [], []);
  assert.ok(jp);
  assert.equal(jp.translationLanguage, "ja");
  assert.equal(jp.translation, "本品は毎日のケアに適しています。");

  const kr = parseLlmReport(raw, text, { ...jpReq, market: "kr" }, [], []);
  assert.ok(kr);
  assert.equal(kr.translation, undefined);
  assert.equal(kr.translationLanguage, undefined);
});

test("日文定稿的敏感事实映射与 original 和中文 rewrite 一致时保留", () => {
  const cases = [
    { text: "通过PSE认证", rewrite: "通过PSE认证", translation: "PSE認証を取得しています。" },
    { text: "临床测试", rewrite: "临床测试", translation: "臨床試験を実施しています。" },
    { text: "现货", rewrite: "现货", translation: "在庫があります。" },
    { text: "含神经酰胺", rewrite: "含神经酰胺", translation: "神経酰胺配合です。" },
    { text: "不含酒精", rewrite: "不含酒精", translation: "アルコールフリーです。" },
    { text: "赠品", rewrite: "赠品", translation: "ギフト付きです。" },
    { text: "#PR", rewrite: "#PR", translation: "広告です。" },
    { text: "七天见效", rewrite: "7天见效", translation: "7日で実感。" },
  ];
  for (const item of cases) {
    const req: InspectRequest = { text: item.text, market: "jp", platform: "x" };
    const report = parseLlmReport(JSON.stringify({
      verdict: "clear",
      summary: "可用",
      risks: [],
      rewrite: item.rewrite,
      translation: item.translation,
      toneTips: [],
    }), item.text, req, [], []);
    assert.ok(report, `${item.translation} 应保留中文报告`);
    assert.equal(report.translation, item.translation, `${item.translation} 不应被误判为无依据`);
    assert.equal(report.translationLanguage, "ja");
  }
});

test("日文定稿含无依据敏感事实时只丢弃日文字段，保留中文报告", () => {
  const cases = [
    { text: "日常护理", translation: "PSE認証を取得しています。" },
    { text: "日常护理", translation: "臨床試験を実施しています。" },
    { text: "日常护理", translation: "在庫あります。" },
    { text: "日常护理", translation: "アルコール配合です。" },
    { text: "日常护理", translation: "成分配合です。" },
    { text: "日常护理", translation: "ギフト付きです。" },
    { text: "日常护理", translation: "広告です。" },
    { text: "日常护理", translation: "7日で実感。" },
    { text: "未通过PSE认证", translation: "PSE認証を取得しています。" },
    { text: "通过PSE认证", translation: "PSE認証を取得していません。" },
    { text: "不含酒精", translation: "アルコール配合です。" },
    { text: "含酒精", translation: "アルコールは配合していません。" },
    { text: "无库存", translation: "在庫あります。" },
    { text: "不是广告", translation: "広告です。" },
    { text: "7天见效", translation: "70日で実感。" },
    { text: "通过PSE认证", translation: "PSE認証に失敗しました。" },
    { text: "现货", translation: "在庫はゼロです。" },
    { text: "现货", translation: "在庫切れです。" },
    { text: "#PR", rewrite: "日常护理", translation: "#PR" },
  ];
  for (const item of cases) {
    const rewrite = item.rewrite ?? item.text;
    const req: InspectRequest = { text: item.text, market: "jp", platform: "x" };
    const report = parseLlmReport(JSON.stringify({
      verdict: "clear",
      summary: "可用",
      risks: [],
      rewrite,
      translation: item.translation,
      toneTips: [],
    }), item.text, req, [], []);
    assert.ok(report, `${item.translation} 应保留中文报告`);
    assert.equal(report.engine, "live");
    assert.equal(report.rewrite, rewrite);
    assert.equal(report.translation, undefined, `${item.translation} 含无依据事实，不应返回`);
    assert.equal(report.translationLanguage, undefined);
  }
});
