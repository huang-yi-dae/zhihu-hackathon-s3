import test from "node:test";
import assert from "node:assert/strict";
import { filterCopyTemplates, getTemplateInspectHref, templateToQuickDraft } from "./TemplateLibrary";

const templates = [
  {
    id: "jp-tiktok-launch",
    title: "日本 TikTok 新品首发",
    market: "jp" as const,
    platform: "tiktok" as const,
    goal: "建立第一波试用",
    summary: "用成分与使用场景解释新品价值。",
    text: "这款精华适合日常保湿。",
    placeholders: ["产品名"],
    riskTags: ["绝对化表达"],
  },
  {
    id: "kr-x-proof",
    title: "韩国 X 用户证言",
    market: "kr" as const,
    platform: "x" as const,
    goal: "沉淀真实口碑",
    summary: "把用户体验转成可核验的表达。",
    text: "使用者反馈质地更清爽。",
    placeholders: ["用户反馈"],
    riskTags: ["效果承诺"],
  },
];

test("模板搜索同时匹配标题、目标与摘要，并支持市场和平台筛选", () => {
  assert.equal(filterCopyTemplates(templates, "成分", "all", "all").length, 1);
  assert.equal(filterCopyTemplates(templates, "", "jp", "all").length, 1);
  assert.equal(filterCopyTemplates(templates, "", "all", "x").length, 1);
  assert.equal(filterCopyTemplates(templates, "", "sea", "all").length, 0);
});

test("用模板时写入禁止自动送检的草稿，并跳到编辑态", () => {
  assert.deepEqual(templateToQuickDraft(templates[0]), {
    text: templates[0].text,
    market: "jp",
    platform: "tiktok",
    autoSubmit: false,
  });
  assert.equal(getTemplateInspectHref(), "/inspect?quick=1&edit=1");
});
