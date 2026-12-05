import test from "node:test";
import assert from "node:assert/strict";
import {
  confidenceForLlmRisk,
  confidenceForRuleRisk,
  matchEvidenceIds,
  normalizeEvidence,
  normalizeReport,
  normalizeRisk,
  reportConfidence,
} from "./report";
import type { Evidence, Risk, Severity } from "./types";
import { runSignals } from "./signals";
function risk(severity: Severity, confidence: number): Risk {
  return {
    id: `risk-${severity}`,
    severity,
    confidence,
    quote: `quote-${severity}`,
    reason: `reason-${severity}`,
    fix: `fix-${severity}`,
    marketTag: "jp",
    evidenceIds: [],
  };
}
test("normalizeEvidence 为旧证据补稳定 id，并保留合法调用方 id", () => {
  const legacy = normalizeEvidence({
    title: "  日本广告合规  ",
    url: " https://example.com/jp ",
    via: "web",
  });
  assert.equal(legacy.title, "日本广告合规");
  assert.equal(legacy.url, "https://example.com/jp");
  assert.equal(legacy.via, "web");
  assert.match(legacy.id, /^ev-builtin-/);
  const explicit = normalizeEvidence(
    { title: "实时依据", url: "https://example.com/live", via: "zhihu" },
    "ev-live-zhihu-3",
  );
  assert.equal(explicit.id, "ev-live-zhihu-3");
});
test("normalizeRisk 兼容旧雷点并补齐置信度与证据锚点", () => {
  const normalized = normalizeRisk(
    {
      id: "legacy-risk",
      severity: "high",
      quote: "100%治愈",
      reason: "医疗功效",
      fix: "删除治疗承诺",
    },
    { marketTag: "jp", evidenceIds: ["ev-builtin-jp-1"] },
  );
  assert.equal(normalized.marketTag, "jp");
  assert.equal(normalized.confidence, 0.95);
  assert.deepEqual(normalized.evidenceIds, ["ev-builtin-jp-1"]);
});
test("规则置信度按严重度固定，LLM 置信度限制在 0 到 1", () => {
  assert.equal(confidenceForRuleRisk("high"), 0.95);
  assert.equal(confidenceForRuleRisk("medium"), 0.8);
  assert.equal(confidenceForRuleRisk("low"), 0.6);
  assert.equal(confidenceForLlmRisk(-1), 0);
  assert.equal(confidenceForLlmRisk(2), 1);
  assert.equal(confidenceForLlmRisk("82%"), 0.82);
  assert.equal(confidenceForLlmRisk("not-a-number"), 0.7);
});
test("reportConfidence 按严重度加权平均并保留两位小数", () => {
  assert.equal(
    reportConfidence([
      risk("high", 0.9),
      risk("medium", 0.6),
      risk("low", 0.3),
    ]),
    0.7,
  );
  assert.equal(
    reportConfidence([risk("medium", 0.81), risk("medium", 0.8)]),
    0.81,
  );
  assert.equal(reportConfidence([]), 0.72);
});
test("规则命中自带置信度与空证据锚点，供上层关联检索依据", () => {
  const risks = runSignals("100%治愈，七天见效", "jp");
  assert.ok(risks.length >= 1);
  for (const item of risks) {
    assert.equal(typeof item.confidence, "number");
    assert.ok(item.confidence >= 0 && item.confidence <= 1);
    assert.deepEqual(item.evidenceIds, []);
  }
});
test("normalizeReport 非日本上下文强制移除日文定稿", () => {
  const report = normalizeReport({
    verdict: "clear",
    risks: [],
    rewrite: "日常护理",
    translation: "毎日のケアです。",
    translationLanguage: "ja",
    engine: "live",
  }, { market: "kr" });
  assert.equal(report.translation, undefined);
  assert.equal(report.translationLanguage, undefined);
});

test("normalizeReport 仅在 fallback 或显式日本上下文保留日文定稿", () => {
  const value = {
    verdict: "clear",
    risks: [],
    rewrite: "日常护理",
    translation: "毎日のケアです。",
    translationLanguage: "ja",
    engine: "live",
  };
  assert.equal(normalizeReport(value, { market: "jp" }).translation, "毎日のケアです。");
  assert.equal(normalizeReport({ ...value, market: "jp" }).translation, "毎日のケアです。");
  assert.equal(
    normalizeReport({
      ...value,
      risks: [{ severity: "medium", quote: "日常", reason: "语气", fix: "调整", marketTag: "jp" }],
    }).translation,
    "毎日のケアです。",
  );
  assert.equal(normalizeReport({ ...value, market: "kr" }).translation, undefined);
  assert.equal(normalizeReport(value).translation, undefined);
});

test("normalizeReport 显式市场优先于 fallback，非日本显式市场删除日文定稿", () => {
  const report = normalizeReport({
    market: "kr",
    verdict: "clear",
    risks: [{ severity: "medium", quote: "日常", reason: "语气", fix: "调整" }],
    rewrite: "日常护理",
    translation: "毎日のケアです。",
    translationLanguage: "ja",
    engine: "live",
  }, { market: "jp" });
  assert.equal(report.translation, undefined);
  assert.equal(report.translationLanguage, undefined);
  assert.equal(report.risks[0].marketTag, "kr");

  const japan = normalizeReport({
    market: "jp",
    verdict: "clear",
    risks: [],
    rewrite: "日常护理",
    translation: "毎日のケアです。",
    translationLanguage: "ja",
    engine: "live",
  }, { market: "kr" });
  assert.equal(japan.translation, "毎日のケアです。");
});

test("normalizeReport 的 verdict 不得低于风险严重度下限", () => {
  const high = normalizeReport({
    verdict: "clear",
    risks: [{ severity: "high", quote: "100%治愈", reason: "医疗功效", fix: "删除" }],
    rewrite: "日常护理",
  }, { market: "jp" });
  assert.equal(high.verdict, "hold");

  const medium = normalizeReport({
    verdict: "clear",
    risks: [{ severity: "medium", quote: "赶紧买", reason: "语气", fix: "调整" }],
    rewrite: "日常护理",
  }, { market: "jp" });
  assert.equal(medium.verdict, "recheck");
});

test("normalizeReport 过滤悬空证据 id，demo 依据来源固定为 mock", () => {
  const report = normalizeReport({
    verdict: "recheck",
    risks: [{
      severity: "medium",
      quote: "赶紧买",
      reason: "语气",
      fix: "调整",
      evidenceIds: ["ev-builtin-real", "ev-builtin-missing"],
    }],
    rewrite: "日常护理",
    evidence: [{ id: "ev-builtin-real", title: "语气建议", url: "https://example.com", via: "zhihu" }],
    evidenceSource: "live",
    engine: "demo",
  }, { market: "jp" });
  assert.deepEqual(report.risks[0].evidenceIds, ["ev-builtin-real"]);
  assert.equal(report.evidenceSource, "mock");
});

test("matchEvidenceIds 按原因与修复关键词只返回相关证据", () => {
  const medicalRisk: Risk = {
    ...risk("high", 0.95),
    reason: "[医疗功效] 化妆品宣称治愈皮肤问题",
    fix: "删除治疗承诺，改为日常护理",
  };
  const evidence: Evidence[] = [
    { id: "ev-medical", title: "日本药机法与医疗功效宣称", url: "https://example.com/medical", via: "zhihu" },
    { id: "ev-tone", title: "日本消费者沟通语气建议", url: "https://example.com/tone", via: "web" },
  ];
  assert.deepEqual(matchEvidenceIds(medicalRisk, evidence), ["ev-medical"]);
  assert.deepEqual(matchEvidenceIds({ ...medicalRisk, reason: "隐私索取", fix: "改用官方表单" }, evidence), []);
});

test("matchEvidenceIds 只用 rule id/category 的窄关键词，避免宽泛误关联", () => {
  const evidence: Evidence[] = [
    { id: "ev-medical", title: "药机法效果词清单", url: "https://example.com/medical", via: "zhihu" },
    { id: "ev-ranking", title: "景品表示法：第一与最强", url: "https://example.com/ranking", via: "web" },
    { id: "ev-tone", title: "消费者催单话术", url: "https://example.com/tone", via: "zhihu" },
    { id: "ev-ad", title: "内돈내산、自费、暗广告与广告标注", url: "https://example.com/ad", via: "web" },
    { id: "ev-broad", title: "广告合规营销焦虑禁忌宗教", url: "https://example.com/broad", via: "web" },
    { id: "ev-kr-ad-law", title: "韩国表示广告法对医疗类比和保证性效果的限制", url: "https://example.com/kr-ad-law", via: "zhihu" },
  ];
  const base = risk("medium", 0.8);
  assert.deepEqual(
    matchEvidenceIds({ ...base, id: "medical-efficacy", reason: "[医疗功效] 治愈" }, evidence),
    ["ev-medical"],
  );
  assert.deepEqual(
    matchEvidenceIds({ ...base, id: "absolute-claim", reason: "[绝对化宣称] 100%" }, evidence),
    ["ev-ranking"],
  );
  assert.deepEqual(
    matchEvidenceIds({ ...base, id: "jp-command-tone", reason: "[敬语与语气] 赶紧买" }, evidence),
    ["ev-tone"],
  );
  assert.deepEqual(
    matchEvidenceIds({ ...base, id: "kr-ad-disclosure", reason: "[广告披露] 내돈내산" }, evidence),
    ["ev-ad"],
  );
  assert.deepEqual(
    matchEvidenceIds({ ...base, id: "kr-exam-stress", reason: "[社会痛点] 升学焦虑" }, evidence),
    [],
  );
  assert.deepEqual(
    matchEvidenceIds({ ...base, id: "sea-etiquette-gesture", reason: "[身体礼仪] 摸头" }, evidence),
    [],
  );
});

test("normalizeReport 兼容旧报告并计算整体置信度", () => {
  const report = normalizeReport(
    {
      verdict: "hold",
      summary: "高风险",
      risks: [
        {
          id: "legacy-risk",
          severity: "high",
          quote: "100%治愈",
          reason: "医疗功效",
          fix: "删除治疗承诺",
        },
      ],
      rewrite: "日常护理",
      toneTips: ["保持克制"],
      evidence: [
        { title: "合规依据", url: "https://example.com", via: "zhihu" },
      ],
      engine: "rules",
    },
    { market: "jp" },
  );
  assert.equal(report.confidence, 0.95);
  assert.equal(report.risks[0].marketTag, "jp");
  assert.deepEqual(report.risks[0].evidenceIds, []);
  assert.match(report.evidence[0].id, /^ev-builtin-/);
  assert.equal(report.translationLanguage, undefined);
});
