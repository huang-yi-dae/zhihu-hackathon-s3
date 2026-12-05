import test from "node:test";
import assert from "node:assert/strict";
import { getQuickInspectIntent, shouldFocusQuickEditor } from "./InspectForm";
import type { QuickDraft } from "@/components/home/QuickInspectForm";

const autoDraft: QuickDraft = {
  text: "首页快速送检文案",
  market: "jp",
  platform: "tiktok",
  autoSubmit: true,
};
const editDraft: QuickDraft = { ...autoDraft, autoSubmit: false };

test("首页快速草稿进入过关台后自动送检", () => {
  assert.equal(getQuickInspectIntent(true, false, autoDraft), "auto-submit");
});

test("模板草稿即使未带 edit=1 也停在编辑态", () => {
  assert.equal(getQuickInspectIntent(true, false, editDraft), "edit");
});

test("edit=1 强制停在编辑态并聚焦文案，不自动送检", () => {
  assert.equal(getQuickInspectIntent(true, true, autoDraft), "edit");
});

test("非快速入口或缺少草稿时不触发快速送检意图", () => {
  assert.equal(getQuickInspectIntent(false, false, autoDraft), "none");
  assert.equal(getQuickInspectIntent(true, false, null), "none");
});

test("模板草稿与 edit=1 都聚焦编辑态，直接进入 edit=1 也聚焦", () => {
  assert.equal(shouldFocusQuickEditor(true, false, editDraft), true);
  assert.equal(shouldFocusQuickEditor(true, true, autoDraft), true);
  assert.equal(shouldFocusQuickEditor(true, true, null), true);
  assert.equal(shouldFocusQuickEditor(true, false, autoDraft), false);
  assert.equal(shouldFocusQuickEditor(false, true, autoDraft), false);
});
