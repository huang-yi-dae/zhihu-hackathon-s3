import test from "node:test";
import assert from "node:assert/strict";
import { copyTemplates, type CopyTemplate } from "./templates";

const templates: CopyTemplate[] = copyTemplates;
const placeholderPattern = /\[[^\[\]\r\n]+\]/g;

test("恰好提供 6 个场景模板", () => {
  assert.equal(templates.length, 6);
});

test("模板标题与市场、平台分布符合 0.4.0 场景规划", () => {
  assert.deepEqual(
    templates.map(({ title, market, platform }) => ({ title, market, platform })),
    [
      { title: "日本 TikTok 美妆口播", market: "jp", platform: "tiktok" },
      { title: "日本 X 数码配件", market: "jp", platform: "x" },
      { title: "日本 品牌对外 新品上市", market: "jp", platform: "brand" },
      { title: "韩国 TikTok 美妆种草", market: "kr", platform: "tiktok" },
      { title: "东南亚 海外社群 产品种草", market: "sea", platform: "community" },
      { title: "东南亚 品牌对外 上市通知", market: "sea", platform: "brand" },
    ],
  );
  assert.deepEqual(
    templates.reduce<Record<string, number>>((counts, template) => {
      counts[template.market] = (counts[template.market] ?? 0) + 1;
      return counts;
    }, {}),
    { jp: 3, kr: 1, sea: 2 },
  );
});

test("每个模板恰好列出 3 个与正文对应的填写占位符", () => {
  for (const template of templates) {
    assert.equal(template.placeholders.length, 3, `${template.id} 应有 3 个占位符`);
    assert.equal(
      new Set(template.placeholders).size,
      3,
      `${template.id} 的占位符不应重复`,
    );

    for (const placeholder of template.placeholders) {
      assert.match(placeholder, /^\[[^\[\]\r\n]+\]$/, `${template.id} 占位符格式无效`);
      assert.ok(
        template.text.includes(placeholder),
        `${template.id} 正文缺少占位符 ${placeholder}`,
      );
    }

    const textPlaceholders = [
      ...new Set(template.text.match(placeholderPattern) ?? []),
    ].sort();
    assert.deepEqual(
      textPlaceholders,
      [...template.placeholders].sort(),
      `${template.id} 正文占位符必须与填写提示一致`,
    );

    const textWithoutPlaceholders = template.text.replace(placeholderPattern, "");
    assert.doesNotMatch(
      textWithoutPlaceholders,
      /[\[\]]/,
      `${template.id} 含未闭合或无效的占位符`,
    );
  }
});

test("模板正文与摘要不预置未经证实的危险事实", () => {
  const dangerousFactPattern =
    /100\s*%|第一|最强|最佳|保证|治愈|疗效|治疗|祛斑|美白|抗老|消炎|认证|销量|库存|合作|联名|官方授权|限时|秒杀|手慢无|立即抢|爆款/i;

  for (const template of templates) {
    assert.doesNotMatch(
      template.text,
      dangerousFactPattern,
      `${template.id} 正文含未经证实的危险事实词`,
    );
    assert.doesNotMatch(
      template.summary,
      dangerousFactPattern,
      `${template.id} 摘要含未经证实的危险事实词`,
    );
  }
});

test("每个模板提供 2–3 个非空且不重复的风险标签", () => {
  for (const template of templates) {
    assert.ok(
      template.riskTags.length >= 2 && template.riskTags.length <= 3,
      `${template.id} 应提供 2–3 个风险标签`,
    );
    assert.equal(
      new Set(template.riskTags).size,
      template.riskTags.length,
      `${template.id} 的风险标签不应重复`,
    );
    for (const riskTag of template.riskTags) {
      assert.ok(riskTag.trim().length > 0, `${template.id} 风险标签不能为空`);
    }
  }
});

test("模板 id 唯一且目标、摘要均为简洁非空文案", () => {
  const ids = templates.map((template) => template.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const template of templates) {
    assert.match(template.id, /^[a-z0-9]+(?:-[a-z0-9]+)+$/);
    assert.ok(template.goal.trim().length > 0, `${template.id} 目标不能为空`);
    assert.ok(template.summary.trim().length > 0, `${template.id} 摘要不能为空`);
    assert.ok(Array.from(template.summary).length <= 40, `${template.id} 摘要不够简洁`);
  }
});
