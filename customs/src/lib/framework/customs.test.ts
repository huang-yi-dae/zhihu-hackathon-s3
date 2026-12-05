import test from "node:test";
import assert from "node:assert/strict";
import { buildInspectSystemPrompt, buildInspectUserPrompt } from "./customs";
import type { Evidence } from "../analysis/types";
const evidence: Evidence[] = [
  {
    id: "ev-live-zhihu-1",
    title: "日本化妆品广告合规",
    url: "https://www.zhihu.com/question/1",
    via: "zhihu",
  },
  {
    id: "ev-builtin-jp-stealth",
    title: "日本暗广告规制",
    url: "https://example.com/jp-ad",
    via: "web",
  },
];
test("用户 prompt 注入可用证据的 id、标题与来源类型", () => {
  const prompt = buildInspectUserPrompt(
    "原文案",
    ["HIGH｜「100%治愈」"],
    evidence,
  );
  assert.match(prompt, /ev-live-zhihu-1/);
  assert.match(prompt, /日本化妆品广告合规/);
  assert.match(prompt, /知乎/);
  assert.match(prompt, /ev-builtin-jp-stealth/);
  assert.match(prompt, /全网/);
  assert.match(prompt, /原文案/);
});
test("日本 prompt 要求置信度、证据 id、日文定稿与待补充占位", () => {
  const prompt = buildInspectSystemPrompt("jp", "tiktok");
  assert.match(prompt, /confidence/);
  assert.match(prompt, /evidenceIds/);
  assert.match(prompt, /translation/);
  assert.match(prompt, /\[待补充：[^\]]+\]/);
  assert.match(prompt, /不得新增未提供的数据、奖项、认证|不编造未提供的数据/);
});
test("非日本 prompt 不要求日文翻译字段", () => {
  const prompt = buildInspectSystemPrompt("kr", "x");
  assert.doesNotMatch(prompt, /"translation"/);
  assert.match(prompt, /confidence/);
  assert.match(prompt, /evidenceIds/);
});
