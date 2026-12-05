import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { RiskList } from "./RiskList";
import type { Risk } from "@/lib/analysis/types";
const risk: Risk = {
  id: "medical-efficacy",
  severity: "high",
  confidence: 0.86,
  quote: "100%治愈",
  reason: "[医疗功效] 不可宣称",
  fix: "删除治疗承诺",
  marketTag: "jp",
  evidenceIds: ["ev-builtin-jp-1"],
};
test("雷点显示置信度并链接到报告内证据锚点", () => {
  const html = renderToStaticMarkup(<RiskList risks={[risk]} />);
  assert.match(html, /置信度/);
  assert.match(html, /86%/);
  assert.match(html, /href="#evidence-ev-builtin-jp-1"/);
  assert.match(html, /ev-builtin-jp-1/);
});
test("雷点没有关联依据时显示人工复核指引", () => {
  const html = renderToStaticMarkup(
    <RiskList risks={[{ ...risk, evidenceIds: [] }]} />,
  );
  assert.match(html, /暂无关联依据/);
  assert.match(html, /人工复核/);
});
