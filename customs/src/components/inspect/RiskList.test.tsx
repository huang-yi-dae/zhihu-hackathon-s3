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

test("风险卡提供稳定锚点、严重度、可信度与完整处置信息", () => {
  const html = renderToStaticMarkup(<RiskList risks={[risk]} />);
  assert.match(html, /id="risk-1"/);
  assert.match(html, /scroll-mt-24/);
  assert.match(html, /高危/);
  assert.match(html, /医疗功效/);
  assert.match(html, /置信度/);
  assert.match(html, /86%/);
  assert.match(html, /100%治愈/);
  assert.match(html, /不可宣称/);
  assert.match(html, /删除治疗承诺/);
});

test("风险卡以证据 chips 链接到报告内证据锚点", () => {
  const html = renderToStaticMarkup(<RiskList risks={[risk]} />);
  assert.match(html, /href="#evidence-ev-builtin-jp-1"/);
  assert.match(html, /依据 1/);
});

test("风险没有关联依据时显示人工复核指引", () => {
  const html = renderToStaticMarkup(
    <RiskList risks={[{ ...risk, evidenceIds: [] }]} />,
  );
  assert.match(html, /暂无关联依据/);
  assert.match(html, /人工复核/);
});

test("零风险时风险卡区域给出发布前复核提示", () => {
  const html = renderToStaticMarkup(<RiskList risks={[]} />);
  assert.match(html, /未命中已知风险/);
  assert.match(html, /人工复核/);
});
