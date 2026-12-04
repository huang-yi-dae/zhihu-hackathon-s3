import type { EvidenceSource, InspectReport, Market, Platform } from "@/lib/analysis/types";
import { MARKET_LABEL, PLATFORM_LABEL } from "@/lib/analysis/types";
import { EngineBadge, EngineNote } from "./EngineBadge";
import { EvidenceList } from "./EvidenceList";
import { ReinspectBar } from "./ReinspectBar";
import { RewriteCompare } from "./RewriteCompare";
import { RiskList } from "./RiskList";
import { SignalScale } from "./SignalScale";
import { Stamp } from "./Stamp";

export function ReportView({
  report,
  original,
  market,
  platform,
  stale,
  loading,
  onRerun,
  onRerunCurrent,
}: {
  report: InspectReport;
  original: string;
  market: Market;
  platform: Platform;
  /** 文案或口径已改动：报告对应的仍是修改前的输入。 */
  stale: boolean;
  loading: boolean;
  onRerun: (market: Market, platform: Platform) => void;
  onRerunCurrent: () => void;
}) {
  const evidenceSource: EvidenceSource | undefined = report.evidenceSource;

  return (
    <div className="space-y-4">
      {stale && (
        <div role="status" className="flex flex-wrap items-center gap-x-2 gap-y-1 border border-amber bg-amber/5 px-4 py-3 text-sm text-desk-700">
          <span>
            输入已修改。下方报告对应的仍是修改前的文案（{MARKET_LABEL[market]} / {PLATFORM_LABEL[platform]}）。
          </span>
          <button
            type="button"
            onClick={onRerunCurrent}
            disabled={loading}
            className="font-semibold text-redline underline decoration-redline/40 underline-offset-4 hover:decoration-redline disabled:opacity-50"
          >
            按当前输入重新送检
          </button>
        </div>
      )}
      <Stamp
        verdict={report.verdict}
        summary={report.summary}
        market={market}
        platform={platform}
        engineBadge={<EngineBadge engine={report.engine} />}
      />
      <div className="px-1">
        <EngineNote engine={report.engine} />
      </div>
      <SignalScale risks={report.risks} />
      <RiskList risks={report.risks} />
      <RewriteCompare
        key={report.rewrite}
        original={original}
        rewrite={report.rewrite}
        toneTips={report.toneTips}
        engine={report.engine}
        stale={stale}
      />
      <EvidenceList evidence={report.evidence} engine={report.engine} evidenceSource={evidenceSource} />
      <ReinspectBar
        market={market}
        platform={platform}
        loading={loading}
        onRerun={onRerun}
      />
    </div>
  );
}
