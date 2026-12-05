import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_SAMPLE_ID,
  defaultSample,
  getSample,
  sampleSummaries,
  samples,
} from "./samples";
import { runSignals } from "../analysis/signals";
import { MARKETS, type Platform } from "../analysis/types";
import { findUnsupportedFacts, findUnsupportedTranslationFacts } from "../analysis/facts";

test("恰好 10 条样本，每个市场至少 3 条且三市场全覆盖", () => {
  assert.equal(samples.length, 10);
  for (const market of MARKETS) {
    assert.ok(
      samples.filter((s) => s.defaultMarket === market).length >= 3,
      `${market} 样本数应至少 3`,
    );
  }
});

test("平台分散：至少覆盖 3 种平台调性，单一平台不超过 4 条", () => {
  const counts = new Map<Platform, number>();
  for (const sample of samples) {
    counts.set(
      sample.defaultPlatform,
      (counts.get(sample.defaultPlatform) ?? 0) + 1,
    );
  }
  assert.ok(counts.size >= 3, `平台种类不足：${counts.size}`);
  for (const [platform, count] of counts) {
    assert.ok(count <= 4, `${platform} 过度集中：${count}`);
  }
});

test("样本 id 唯一且可按 id 取回", () => {
  const ids = samples.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) {
    assert.equal(getSample(id)?.id, id);
  }
  assert.equal(getSample("not-exist"), undefined);
});

test("预烘焙报告结构完整，engine 恒为 demo", () => {
  for (const sample of samples) {
    const report = sample.bakedReport;
    assert.equal(report.engine, "demo");
    if (report.verdict === "clear") {
      assert.equal(report.risks.length, 0, `${sample.id} 放行样本不得带雷点`);
    } else {
      assert.ok(report.risks.length >= 1, `${sample.id} 至少 1 条雷点`);
    }
    assert.ok(report.rewrite.length > 0);
    assert.ok(report.summary.length > 0);
    assert.ok(report.toneTips.length >= 2);
    assert.ok(report.evidence.length >= 1);
    assert.equal(report.evidenceSource, "mock");
    const evidenceIds = new Set(report.evidence.map((item) => item.id));
    for (const risk of report.risks) {
      for (const id of risk.evidenceIds) {
        assert.ok(evidenceIds.has(id), `${sample.id} 的 ${risk.id} 引用了报告外证据 ${id}`);
      }
    }
    for (const evidence of report.evidence) {
      assert.match(evidence.url, /^https?:\/\//);
      assert.ok(["zhihu", "web"].includes(evidence.via));
    }
  }
});

test("预烘焙雷点的 quote 必须逐字出自样本原文", () => {
  for (const sample of samples) {
    for (const risk of sample.bakedReport.risks) {
      assert.ok(risk.quote.length > 0, `${sample.id} quote 为空`);
      assert.ok(
        sample.text.includes(risk.quote),
        `${sample.id} quote 不在原文中：${risk.quote}`,
      );
      assert.equal(risk.marketTag, sample.defaultMarket);
      assert.ok(risk.fix.length > 0);
    }
  }
});

test("三种判定齐备：至少各有 1 条 clear / hold / recheck", () => {
  const verdicts = samples.map((s) => s.bakedReport.verdict);
  assert.ok(verdicts.includes("clear"), "缺少放行样本");
  assert.ok(verdicts.includes("hold"), "缺少扣关样本");
  assert.ok(verdicts.includes("recheck"), "缺少补检样本");
  assert.ok(verdicts.some((v) => v !== "clear"), "不能全是放行");
});

test("放行样本的原文必须跑不出规则雷点", () => {
  const clearSamples = samples.filter((s) => s.bakedReport.verdict === "clear");
  assert.ok(clearSamples.length >= 1);
  for (const sample of clearSamples) {
    assert.deepEqual(
      runSignals(sample.text, sample.defaultMarket),
      [],
      `${sample.id} 原文命中了规则，不应标为放行`,
    );
  }
});

test("预烘焙改写不得新增原文没有的事实", () => {
  for (const sample of samples) {
    assert.deepEqual(
      findUnsupportedFacts(sample.text, sample.bakedReport.rewrite),
      [],
      `${sample.id} 的预烘焙改写包含无依据事实`,
    );
  }
});

test("日本样本带日文定稿，其他市场不显示日文栏", () => {
  for (const sample of samples) {
    if (sample.defaultMarket === "jp") {
      assert.equal(sample.bakedReport.translationLanguage, "ja");
      assert.ok(sample.bakedReport.translation);
    } else {
      assert.equal(sample.bakedReport.translation, undefined);
      assert.equal(sample.bakedReport.translationLanguage, undefined);
    }
  }
});

test("预烘焙日文定稿不得新增 original 与中文 rewrite 未支持的事实", () => {
  for (const sample of samples) {
    if (!sample.bakedReport.translation) continue;
    assert.deepEqual(
      findUnsupportedTranslationFacts(
        sample.text,
        sample.bakedReport.rewrite,
        sample.bakedReport.translation,
      ),
      [],
      `${sample.id} 的日文定稿包含无依据事实`,
    );
  }
});

test("默认预填样本存在且为扣关态", () => {
  const sample = defaultSample();
  assert.equal(sample.id, DEFAULT_SAMPLE_ID);
  assert.equal(sample.bakedReport.verdict, "hold");
  assert.ok(sample.bakedReport.risks.length >= 1);
});

test("sampleSummaries 不泄漏完整报告", () => {
  const list = sampleSummaries();
  assert.equal(list.length, samples.length);
  for (const item of list) {
    assert.ok(!("bakedReport" in item));
    const source = getSample(item.id)!;
    assert.equal(item.riskCount, source.bakedReport.risks.length);
    if (item.verdict !== "clear") {
      assert.ok(item.riskCount >= 1, `${item.id} 非放行样本应有雷点`);
    }
  }
});
