import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { copyTemplates } from "@/lib/templates";
import { TemplateCard } from "./TemplateCard";

test("模板卡只让 pendingId 对应的当前卡片进入 loading", () => {
  const html = renderToStaticMarkup(
    <>
      <TemplateCard template={copyTemplates[0]} pendingId={copyTemplates[1].id} onUse={() => {}} />
      <TemplateCard template={copyTemplates[1]} pendingId={copyTemplates[1].id} onUse={() => {}} />
    </>,
  );

  assert.equal((html.match(/正在进入审校台…/g) ?? []).length, 1);
  assert.equal((html.match(/disabled=""/g) ?? []).length, 1);
  assert.equal((html.match(/>用此模板</g) ?? []).length, 1);
});
