import type {
  EvidenceSource,
  InspectReport,
  Market,
  Platform,
  Risk,
  Severity,
} from "@/lib/analysis/types";
import { MARKET_LABEL, PLATFORM_LABEL, SEVERITY_LABEL } from "@/lib/analysis/types";
import { EngineBadge, EngineNote } from "./EngineBadge";
import { EvidenceList } from "./EvidenceList";
import { ReinspectBar } from "./ReinspectBar";
import { ReportExportMenu } from "./ReportExportMenu";
import { RewriteCompare } from "./RewriteCompare";
import { RiskList } from "./RiskList";
import { RiskOverview } from "./RiskOverview";
import { SignalScale } from "./SignalScale";
import { Stamp } from "./Stamp";

const DIRECTORY_SEVERITY: Record<Severity, string> = {
  high: "bg-redline",
  medium: "bg-amber",
  low: "bg-desk-500",
};

function categoryOf(risk: Risk): string {
  return risk.reason.match(/^\s*\[([^\]]+)\]/)?.[1] ?? "风险点";
}

function RiskDirectory({ risks }: { risks: Risk[] }) {
  return (
    <nav aria-label="风险目录" className="risk-directory rounded-2xl border border-desk-300 bg-desk-100 p-3 shadow-sm lg:sticky lg:top-24 print:hidden">
      <div className="flex items-baseline justify-between gap-2 px-1 pb-2">
        <h2 className="text-sm font-bold text-desk-900">风险目录</h2>
        <span className="mono-num text-xs text-desk-500">{risks.length} 条</span>
      </div>
      {risks.length === 0 ? (
        <p className="rounded-xl bg-desk-50 px-3 py-4 text-sm leading-6 text-desk-500">
          暂无风险项，可按右侧口径人工复核。
        </p>
      ) : (
        <ol className="space-y-1">
          {risks.map((risk, index) => (
            <li key={`${risk.id}-${index}`}>
              <a
                href={`#risk-${index + 1}`}
                className="flex min-h-11 items-center gap-2.5 rounded-xl px-2.5 py-2 transition hover:bg-desk-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-redline"
              >
                <span className={`h-2 w-2 shrink-0 rounded-full ${DIRECTORY_SEVERITY[risk.severity]}`} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium text-desk-900">
                    {String(index + 1).padStart(2, "0")} · {categoryOf(risk)}
                  </span>
                  <span className="block truncate text-[11px] text-desk-500">
                    {SEVERITY_LABEL[risk.severity]} · {Math.round(risk.confidence * 100)}%
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      )}
    </nav>
  );
}

function ReportContextPanel({
  report,
  market,
  platform,
}: {
  report: InspectReport;
  market: Market;
  platform: Platform;
}) {
  return (
    <section aria-labelledby="report-context-title" className="rounded-2xl border border-desk-300 bg-desk-100 p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 id="report-context-title" className="text-base font-bold text-desk-900">证据与口径</h2>
        <EngineBadge engine={report.engine} />
      </div>
      <dl className="mt-3 space-y-2 text-xs">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-desk-500">市场</dt>
          <dd className="font-medium text-desk-900">{MARKET_LABEL[market]}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-desk-500">平台</dt>
          <dd className="font-medium text-desk-900">{PLATFORM_LABEL[platform]}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-desk-500">整体可信度</dt>
          <dd className="mono-num text-sm font-bold text-desk-900">{Math.round(report.confidence * 100)}%</dd>
        </div>
      </dl>
      <div className="mt-3"><SignalScale risks={report.risks} /></div>
      <div className="mt-3"><EngineNote engine={report.engine} /></div>
      <p className="mt-3 border-t border-desk-200 pt-3 text-[11px] leading-5 text-desk-500">
        自动化结果仅供内容风险参考，不构成法律意见；发布前请人工复核。
      </p>
    </section>
  );
}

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
    <div className="space-y-5" aria-busy={loading}>
      <Stamp
        verdict={report.verdict}
        summary={report.summary}
        market={market}
        platform={platform}
        confidence={report.confidence}
        engineBadge={<EngineBadge engine={report.engine} />}
        actions={<ReportExportMenu report={report} original={original} market={market} platform={platform} />}
      />

      {stale && (
        <div role="status" className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-amber/30 bg-amber/5 px-4 py-3 text-sm text-desk-700 print:hidden">
          <span>
            输入已修改。下方报告对应的仍是修改前的文案（{MARKET_LABEL[market]} / {PLATFORM_LABEL[platform]}）。
          </span>
          <button
            type="button"
            onClick={onRerunCurrent}
            disabled={loading}
            className="min-h-11 cursor-pointer font-semibold text-redline underline decoration-redline/40 underline-offset-4 transition hover:decoration-redline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-redline disabled:cursor-not-allowed disabled:opacity-50 print:hidden"
          >
            按当前输入重新送检
          </button>
        </div>
      )}

      <RiskOverview risks={report.risks} />

      <div className="report-workbench grid items-start gap-4 lg:grid-cols-[190px_minmax(0,1fr)_280px]">
        <RiskDirectory risks={report.risks} />
        <RiskList risks={report.risks} />
        <aside aria-label="证据与口径栏" className="min-w-0 space-y-4">
          <ReportContextPanel report={report} market={market} platform={platform} />
          <EvidenceList evidence={report.evidence} engine={report.engine} evidenceSource={evidenceSource} />
        </aside>
      </div>

      <RewriteCompare
        key={`${report.rewrite}:${report.translation ?? ""}`}
        market={market}
        original={original}
        rewrite={report.rewrite}
        translation={report.translation}
        toneTips={report.toneTips}
        engine={report.engine}
        stale={stale}
      />

      <div className="print:hidden">
        <ReinspectBar
          market={market}
          platform={platform}
          loading={loading}
          onRerun={onRerun}
        />
      </div>
    </div>
  );
}
