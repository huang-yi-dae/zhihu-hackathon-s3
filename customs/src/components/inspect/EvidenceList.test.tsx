import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { EvidenceList } from "./EvidenceList";

function render(engine: "demo" | "rules" | "live", evidenceSource?: "live" | "partial" | "mock") {
  return renderToStaticMarkup(
    <EvidenceList
      engine={engine}
      evidenceSource={evidenceSource}
      evidence={[{ id: "ev-builtin-jp-1", title: "测试依据", url: "https://example.com", via: "zhihu" }]}
    />,
  );
}

test("demo 报告固定展示内置示例依据，不误标实时搜索", () => {
  assert.match(render("demo", "live"), /演示报告的内置示例依据/);
  assert.match(render("demo", "partial"), /演示报告的内置示例依据/);
  assert.match(render("demo", "mock"), /演示报告的内置示例依据/);
});

test("rules 报告继续如实说明依据来源", () => {
  assert.match(render("rules", "live"), /依据来自知乎与全网搜索/);
  assert.match(render("rules", "partial"), /部分依据来自实时搜索/);
  assert.match(render("rules", "mock"), /本次未取得实时搜索结果/);
});

test("依据显示稳定 id 锚点，空依据给出人工复核指引", () => {
  const html = render("live", "live");
  assert.match(html, /id="evidence-ev-builtin-jp-1"/);
  assert.match(html, /ev-builtin-jp-1/);

  const empty = renderToStaticMarkup(
    <EvidenceList engine="rules" evidenceSource="mock" evidence={[]} />,
  );
  assert.match(empty, /暂无可引用依据/);
  assert.match(empty, /人工复核/);
});
