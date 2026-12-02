import test from "node:test";
import assert from "node:assert/strict";
import { RULES, rulesForMarket, runSignals } from "./signals";
import { MARKETS, type Market } from "./types";

test("每个市场至少配置 8 条规则", () => {
  for (const market of MARKETS) {
    assert.ok(
      rulesForMarket(market).length >= 8,
      `${market} 规则数不足：${rulesForMarket(market).length}`,
    );
  }
});

test("规则 id 唯一", () => {
  const ids = RULES.map((rule) => rule.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("jp: 绝对化功效宣称命中并带 quote", () => {
  const text = "本品100%治愈失眠，七天见效！";
  const risks = runSignals(text, "jp");
  assert.ok(
    risks.some((r) => r.quote.includes("100%") || r.quote.includes("治愈")),
  );
  assert.ok(risks.some((r) => r.severity === "high"));
});

test("kr: 贬低竞品式话术命中", () => {
  const risks = runSignals("别人家的都是垃圾，只有我们最强", "kr");
  assert.ok(risks.length >= 1);
});

test("sea: 宗教敏感比喻命中", () => {
  const risks = runSignals("像礼拜一样每天膜拜这款神器", "sea");
  assert.ok(risks.length >= 1);
  assert.ok(risks.some((r) => r.severity === "high"));
});

test("命中结果的 quote 必须是原文真实子串且非空", () => {
  const cases: Array<[string, Market]> = [
    ["本品100%治愈失眠，赶紧买，宝宝们手慢无", "jp"],
    ["明星同款医美级精华，白到发光，买不起就别看", "kr"],
    ["像礼拜一样膜拜这瓶啤酒味身体乳，博一把", "sea"],
  ];
  for (const [text, market] of cases) {
    const risks = runSignals(text, market);
    assert.ok(risks.length >= 2, `${market} 应命中多条`);
    for (const risk of risks) {
      assert.ok(risk.quote.length > 0, "quote 不可为空");
      assert.ok(text.includes(risk.quote), `quote 必须来自原文：${risk.quote}`);
      assert.equal(risk.marketTag, market);
      assert.ok(risk.reason.length > 0);
      assert.ok(risk.fix.length > 0);
    }
  }
});

test("干净文案不命中", () => {
  const risks = runSignals(
    "这支保湿精华含 5% 神经酰胺，适合干燥季节的日常护理，使用感受因人而异。",
    "jp",
  );
  assert.equal(risks.length, 0);
});

test("空文本返回空数组", () => {
  assert.deepEqual(runSignals("   ", "kr"), []);
});

test("高危排在前面", () => {
  const risks = runSignals("四件套限定，100%治愈，赶紧买", "jp");
  assert.ok(risks.length >= 2);
  assert.equal(risks[0].severity, "high");
});

test("市场隔离：东南亚宗教规则不会在日本市场命中", () => {
  const text = "像礼拜一样每天使用";
  assert.equal(runSignals(text, "sea").length >= 1, true);
  assert.equal(
    runSignals(text, "jp").some((r) => r.id === "sea-religion-metaphor"),
    false,
  );
});
