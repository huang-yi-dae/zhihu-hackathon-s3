import test from "node:test";
import assert from "node:assert/strict";
import { inspectCopy, parseLlmReport, rulesFallback } from "./inspect";
import { samples } from "../data/samples";
import { runSignals } from "./signals";
import type { InspectRequest } from "./types";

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

test("demo 报告保留真实证据时，evidenceSource 如实为 live", async () => {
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
    assert.equal(report.evidenceSource, "live");
    assert.ok(report.evidence.some((item) => item.url.includes("question/99")));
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
