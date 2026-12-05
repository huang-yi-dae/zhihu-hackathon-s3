import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { ReportView } from "./ReportView";
import type { InspectReport } from "@/lib/analysis/types";
const report: InspectReport = {
  verdict: "hold",
  summary: "高风险",
  risks: [],
  rewrite: "日常护理",
  toneTips: [],
  evidence: [],
  engine: "rules",
  evidenceSource: "mock",
  confidence: 0.86,
};
test("报告展示整体置信度与人工复核说明", () => {
  const html = renderToStaticMarkup(
    <ReportView
      report={report}
      original="原文"
      market="jp"
      platform="tiktok"
      stale={false}
      loading={false}
      onRerun={() => {}}
      onRerunCurrent={() => {}}
    />,
  );
  assert.match(html, /整体置信度/);
  assert.match(html, /86%/);
  assert.match(html, /人工复核/);
});
