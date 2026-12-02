import type { InspectReport } from "@/lib/analysis/types";
import { EngineBadge, EngineNote } from "./EngineBadge";
import { EvidenceList } from "./EvidenceList";
import { RewriteCompare } from "./RewriteCompare";
import { RiskList } from "./RiskList";
import { Stamp } from "./Stamp";

export function ReportView({
  report,
  original,
}: {
  report: InspectReport;
  original: string;
}) {
  return (
    <div className="space-y-4">
      <Stamp
        verdict={report.verdict}
        summary={report.summary}
        engineBadge={<EngineBadge engine={report.engine} />}
      />
      <div className="px-1">
        <EngineNote engine={report.engine} />
      </div>
      <RiskList risks={report.risks} />
      <RewriteCompare
        original={original}
        rewrite={report.rewrite}
        toneTips={report.toneTips}
      />
      <EvidenceList evidence={report.evidence} />
    </div>
  );
}
