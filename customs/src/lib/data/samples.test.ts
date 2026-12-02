import test from "node:test";
import assert from "node:assert/strict";
import { getSample, sampleSummaries, samples } from "./samples";
import { MARKETS, type Platform } from "../analysis/types";

test("恰好 9 条样本，每个市场 3 条", () => {
  assert.equal(samples.length, 9);
  for (const market of MARKETS) {
    assert.equal(
      samples.filter((s) => s.defaultMarket === market).length,
      3,
      `${market} 样本数应为 3`,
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
    assert.ok(report.risks.length >= 1, `${sample.id} 至少 1 条雷点`);
    assert.ok(report.rewrite.length > 0);
    assert.ok(report.summary.length > 0);
    assert.ok(report.toneTips.length >= 2);
    assert.ok(report.evidence.length >= 1);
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

test("至少有一条扣关样本，且没有全是 clear", () => {
  const verdicts = samples.map((s) => s.bakedReport.verdict);
  assert.ok(verdicts.includes("hold"));
  assert.ok(verdicts.some((v) => v !== "clear"));
});

test("sampleSummaries 不泄漏完整报告", () => {
  const list = sampleSummaries();
  assert.equal(list.length, samples.length);
  for (const item of list) {
    assert.ok(!("bakedReport" in item));
    assert.ok(item.riskCount >= 1);
  }
});
