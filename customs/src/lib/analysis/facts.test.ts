import test from "node:test";
import assert from "node:assert/strict";
import {
  findUnsupportedFacts,
  findUnsupportedTranslationFacts,
  normalizeCompareText,
} from "./facts";

test("normalizeCompareText 只 trim，不删除或改写任何语义符号", () => {
  assert.equal(normalizeCompareText("  Ａ，Ｂ 100%！  "), "Ａ，Ｂ 100%！");
  assert.notEqual(normalizeCompareText("100%"), normalizeCompareText("100"));
  assert.notEqual(normalizeCompareText("3.5"), normalizeCompareText("35"));
  assert.notEqual(normalizeCompareText("#PR"), normalizeCompareText("PR"));
  assert.notEqual(normalizeCompareText("+5"), normalizeCompareText("5"));
  assert.notEqual(normalizeCompareText("A B"), normalizeCompareText("AB"));
  assert.notEqual(normalizeCompareText("新品上市"), normalizeCompareText("新品延后"));
});

test("findUnsupportedFacts 将中文与阿拉伯数字按数值和单位等价归一化", () => {
  assert.deepEqual(findUnsupportedFacts("七天见效", "7天见效"), []);
  assert.deepEqual(findUnsupportedFacts("7天见效", "七天见效"), []);
  assert.deepEqual(findUnsupportedFacts("三十五毫升", "35ml"), []);
  assert.deepEqual(findUnsupportedFacts("七", "7"), []);
  assert.deepEqual(findUnsupportedFacts("百分之五烟酰胺", "5%烟酰胺"), []);
  assert.ok(findUnsupportedFacts("百分之五烟酰胺", "5烟酰胺").length > 0);
});

test("findUnsupportedFacts 不会把百分比、小数、符号或不同单位当成等价数字", () => {
  assert.ok(findUnsupportedFacts("100", "100%").length > 0);
  assert.ok(findUnsupportedFacts("3.5", "35").length > 0);
  assert.ok(findUnsupportedFacts("7天", "70天").length > 0);
  assert.ok(findUnsupportedFacts("+5", "5").length > 0);
  assert.ok(findUnsupportedFacts("7天", "7周").length > 0);
});

test("findUnsupportedFacts 的规范化为 NFKC、小写、去空白与中文数字归一化", () => {
  assert.deepEqual(
    findUnsupportedFacts("通过 ＰＳＥ 认证，七天见效", "通过pse认证，7天见效"),
    [],
  );
});

test("findUnsupportedFacts 的极性不会跨越标点借用另一句的事实", () => {
  const facts = findUnsupportedFacts("PSE认证未通过，现货", "通过PSE认证，现货");
  assert.ok(facts.some((fact) => /PSE|认证/.test(fact)));
  assert.ok(!facts.includes("现货"));
});

test("findUnsupportedFacts 捕获原文没有的医疗功效与绝对化宣称", () => {
  const claims = [
    "治愈", "治疗", "祛斑", "消炎", "抗衰老", "美白", "生发", "根治",
    "疗效", "药用", "医疗级", "100%", "最强", "第一", "零风险", "稳赚",
  ];
  for (const claim of claims) {
    const facts = findUnsupportedFacts("日常护理", `全新${claim}配方`);
    assert.ok(facts.some((fact) => fact.includes(claim)), `${claim} 应被标记`);
  }
  assert.deepEqual(findUnsupportedFacts("100%治愈", "100%治愈"), []);
});

test("findUnsupportedFacts 捕获 signals 高风险词表中的补齐医疗宣称", () => {
  const cases = [
    ["日常护理", "全新抗癌配方", "抗癌"],
    ["日常护理", "帮助降血糖", "降血糖"],
    ["日常护理", "帮助降血压", "降血压"],
    ["日常护理", "具有药效", "药效"],
    ["日常护理", "媲美医美", "媲美医美"],
    ["日常护理", "帮助去皱", "去皱"],
  ] as const;
  for (const [original, rewrite, claim] of cases) {
    const facts = findUnsupportedFacts(original, rewrite);
    assert.ok(facts.some((fact) => fact.includes(claim)), `${rewrite} 应被标记`);
  }
});

test("findUnsupportedFacts 捕获原文没有的数字与百分比", () => {
  const facts = findUnsupportedFacts(
    "保湿精华",
    "含 5% 烟酰胺，建议使用 28 天",
  );
  assert.ok(facts.some((fact) => fact.includes("5%")));
  assert.ok(facts.some((fact) => fact.includes("28")));
});

test("findUnsupportedFacts 捕获认证、测试与库存编造", () => {
  const facts = findUnsupportedFacts(
    "日常保湿精华",
    "通过 PSE 认证，临床测试有效，现货发售",
  );
  assert.ok(facts.some((fact) => /PSE|认证/.test(fact)));
  assert.ok(facts.some((fact) => /测试/.test(fact)));
  assert.ok(facts.some((fact) => /现货/.test(fact)));
});

test("findUnsupportedFacts 捕获赠品、PR 关系与成分编造", () => {
  const facts = findUnsupportedFacts(
    "一瓶身体乳",
    "买一赠一，纯自费不是广告，含神经酰胺",
  );
  assert.ok(facts.some((fact) => /赠/.test(fact)));
  assert.ok(facts.some((fact) => /自费|广告/.test(fact)));
  assert.ok(facts.some((fact) => /神经酰胺/.test(fact)));
});

test("findUnsupportedFacts 允许原文已有事实和待补充占位", () => {
  const original = "本品含 5% 烟酰胺，通过 PSE 认证，现货，买一赠一，#PR";
  const rewrite =
    "5% 烟酰胺；PSE 认证；现货；买一赠一；#PR。[待补充：适用肤质]";
  assert.deepEqual(findUnsupportedFacts(original, rewrite), []);
});

test("findUnsupportedFacts 检查认证事实的否定与极性一致性", () => {
  assert.ok(findUnsupportedFacts("未通过PSE认证", "通过PSE认证").length > 0);
  assert.ok(findUnsupportedFacts("通过PSE认证", "未通过PSE认证").length > 0);
  assert.deepEqual(findUnsupportedFacts("未通过PSE认证", "未通过PSE认证"), []);
  assert.deepEqual(findUnsupportedFacts("通过PSE认证", "PSE认证"), []);
});

test("findUnsupportedFacts 识别认证后缀否定，不放行相反的通过声明", () => {
  for (const original of ["PSE认证未通过", "PSE认证不通过", "PSE认证没过", "PSE认证失败"]) {
    assert.ok(findUnsupportedFacts(original, "通过PSE认证").length > 0);
    assert.deepEqual(findUnsupportedFacts(original, original), []);
  }
  assert.deepEqual(findUnsupportedFacts("PSE认证未通过", "未通过PSE认证"), []);
});

test("findUnsupportedFacts 同概念同极性时允许正常改写与语序变化", () => {
  const cases = [
    ["含神经酰胺", "神经酰胺成分"],
    ["不含酒精", "配方不含酒精"],
    ["酒精未添加", "不含酒精"],
    ["0酒精", "配方不含酒精"],
    ["现货", "有货"],
    ["无库存", "没有库存"],
    ["#PR", "付费合作"],
    ["不是广告", "并非广告"],
    ["PSE认证未通过", "未通过PSE认证"],
  ] as const;
  for (const [original, rewrite] of cases) {
    assert.deepEqual(
      findUnsupportedFacts(original, rewrite),
      [],
      `${original} → ${rewrite} 的概念与极性一致，应放行`,
    );
  }
});

test("findUnsupportedFacts 放行用户给出的正常改写", () => {
  assert.deepEqual(
    findUnsupportedFacts("含5%烟酰胺", "含5%烟酰胺的本品"),
    [],
  );
  assert.deepEqual(
    findUnsupportedFacts(
      "通过PSE认证实测65W",
      "本产品已通过PSE认证实测输出稳定在65W",
    ),
    [],
  );
  assert.deepEqual(
    findUnsupportedFacts("现货发售买一赠一", "现货有售购买即赠赠品"),
    [],
  );
});

test("findUnsupportedFacts 继续拦截反向认证事实", () => {
  for (const original of [
    "PSE认证未通过",
    "PSE认证不通过",
    "PSE认证没过",
    "PSE认证失败",
  ]) {
    assert.ok(
      findUnsupportedFacts(original, "通过PSE认证").length > 0,
      `${original} 不应支持「通过PSE认证」`,
    );
  }
});

test("findUnsupportedFacts 继续拦截反向酒精事实", () => {
  for (const original of [
    "酒精未添加",
    "未添加酒精",
    "0酒精",
    "0%酒精",
    "酒精为0",
  ]) {
    assert.ok(
      findUnsupportedFacts(original, "含酒精").length > 0,
      `${original} 不应支持「含酒精」`,
    );
  }
});

test("findUnsupportedFacts 继续拦截零库存反向事实", () => {
  assert.ok(findUnsupportedFacts("库存为零", "现货").length > 0);
  assert.deepEqual(findUnsupportedFacts("库存为零", "无库存"), []);
});

test("findUnsupportedFacts 医疗新增仍 flagged", () => {
  assert.ok(findUnsupportedFacts("日常护理", "全新医疗级配方").length > 0);
  assert.ok(findUnsupportedFacts("日常护理", "全新治愈配方").length > 0);
});

test("findUnsupportedFacts 否定极性不会跨对照或后续概念泄漏", () => {
  assert.deepEqual(findUnsupportedFacts("不含酒精但含烟酰胺", "含烟酰胺"), []);
  assert.deepEqual(findUnsupportedFacts("不是广告而是付费合作", "付费合作"), []);
  assert.deepEqual(findUnsupportedFacts("无库存但有货", "有货"), []);
  assert.deepEqual(findUnsupportedFacts("烟酰胺不含酒精", "含烟酰胺"), []);
  assert.ok(findUnsupportedFacts("酒精未添加但含烟酰胺", "含酒精").length > 0);
});

test("findUnsupportedFacts 检查成分事实的否定与极性一致性", () => {
  assert.ok(findUnsupportedFacts("日常护理", "产品成分").length > 0);
  assert.deepEqual(findUnsupportedFacts("含神经酰胺", "含神经酰胺"), []);
  assert.ok(findUnsupportedFacts("不含酒精", "含酒精").length > 0);
  assert.ok(findUnsupportedFacts("含酒精", "不含酒精").length > 0);
  assert.deepEqual(findUnsupportedFacts("不含酒精", "不含酒精"), []);
});

test("findUnsupportedFacts 识别未添加、0 酒精与无酒精的否定极性", () => {
  for (const original of [
    "酒精未添加", "未添加酒精", "0酒精", "0%酒精", "酒精为0", "无酒精", "不含酒精",
  ]) {
    assert.ok(
      findUnsupportedFacts(original, "含酒精").length > 0,
      `${original} 不应支持「含酒精」`,
    );
    assert.deepEqual(findUnsupportedFacts(original, original), []);
  }
  assert.deepEqual(findUnsupportedFacts("酒精未添加", "酒精未添加"), []);
  assert.deepEqual(findUnsupportedFacts("0酒精", "0酒精"), []);
  assert.deepEqual(findUnsupportedFacts("不仅含酒精", "含酒精"), []);
});

test("findUnsupportedFacts 只放行同概念同极性，不用其他成分替代通用成分", () => {
  assert.ok(findUnsupportedFacts("含神经酰胺", "产品成分").length > 0);
  assert.ok(findUnsupportedFacts("不含神经酰胺", "产品成分").length > 0);
});

test("findUnsupportedFacts 检查库存事实的否定与极性一致性", () => {
  assert.ok(findUnsupportedFacts("无库存", "现货").length > 0);
  assert.ok(findUnsupportedFacts("售完", "有货").length > 0);
  assert.ok(findUnsupportedFacts("库存为零", "现货").length > 0);
  assert.deepEqual(findUnsupportedFacts("库存为零", "库存为零"), []);
  assert.deepEqual(findUnsupportedFacts("现货", "现货"), []);
  assert.deepEqual(findUnsupportedFacts("无库存", "无库存"), []);
});

test("findUnsupportedFacts 检查 PR 披露事实的否定与极性一致性", () => {
  assert.ok(findUnsupportedFacts("不是广告", "#PR").length > 0);
  assert.ok(findUnsupportedFacts("#PR", "不是广告").length > 0);
  assert.deepEqual(findUnsupportedFacts("#PR", "#PR"), []);
  assert.deepEqual(findUnsupportedFacts("不是广告", "不是广告"), []);
});

test("日文定稿识别认证否定式，不保留与中文相反的 translation", () => {
  for (const translation of [
    "PSE認証を取得していません。",
    "PSE認証はありません。",
    "PSE未認証。",
    "PSE無認証。",
  ]) {
    assert.ok(
      findUnsupportedTranslationFacts("通过PSE认证", "通过PSE认证", translation).length > 0,
      `${translation} 不应被放行`,
    );
  }
});

test("日文定稿识别酒精否定式，不保留与中文相反的 translation", () => {
  for (const translation of [
    "アルコールは配合していません。",
    "アルコールはありません。",
    "アルコール未配合。",
    "アルコール無配合。",
  ]) {
    assert.ok(
      findUnsupportedTranslationFacts("含酒精", "含酒精", translation).length > 0,
      `${translation} 不应被放行`,
    );
  }
});

test("日文定稿遇到失败、零值或缺货表达直接标记，不尝试事实匹配", () => {
  for (const translation of [
    "PSE認証に失敗しました。",
    "在庫はゼロです。",
    "在庫切れです。",
  ]) {
    assert.ok(
      findUnsupportedTranslationFacts("通过PSE认证", "通过PSE认证", translation).length > 0,
      `${translation} 应直接标记`,
    );
  }
  assert.ok(
    findUnsupportedTranslationFacts("不含酒精", "不含酒精", "アルコールはありません。").length > 0,
    "日文否定表达即使与中文否定事实同向，也按保守策略直接标记",
  );
});

test("日文非负向敏感事实只由中文 rewrite 的概念支持", () => {
  assert.ok(
    findUnsupportedTranslationFacts("含酒精", "日常护理", "アルコール配合です。").length > 0,
  );
  assert.deepEqual(
    findUnsupportedTranslationFacts("日常护理", "含酒精", "アルコール配合です。"),
    [],
  );
  assert.ok(
    findUnsupportedTranslationFacts("#PR", "日常护理", "#PR").length > 0,
  );
  assert.deepEqual(
    findUnsupportedTranslationFacts("日常护理", "#PR", "#PR"),
    [],
  );
});
