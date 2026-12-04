import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { EvidenceList } from "./EvidenceList";

function render(engine: "demo" | "rules" | "live", evidenceSource?: "live" | "partial" | "mock") {
  return renderToStaticMarkup(
    <EvidenceList
      engine={engine}
      evidenceSource={evidenceSource}
      evidence={[{ title: "测试依据", url: "https://example.com", via: "zhihu" }]}
    />,
  );
}

test("demo 报告不会把实时依据误写成内置示例", () => {
  assert.match(render("demo", "live"), /演示报告；依据来自实时搜索/);
  assert.match(render("demo", "partial"), /演示报告；部分依据来自实时搜索/);
  assert.match(render("demo", "mock"), /演示报告的内置示例依据/);
});

test("rules 报告继续如实说明依据来源", () => {
  assert.match(render("rules", "live"), /依据来自知乎与全网搜索/);
  assert.match(render("rules", "partial"), /部分依据来自实时搜索/);
  assert.match(render("rules", "mock"), /本次未取得实时搜索结果/);
});
