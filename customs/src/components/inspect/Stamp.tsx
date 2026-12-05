import type { ReactNode } from "react";
import type { Market, Platform, Verdict } from "@/lib/analysis/types";
import { MARKET_LABEL, PLATFORM_LABEL, VERDICT_LABEL, VERDICT_NOTE } from "@/lib/analysis/types";

const STYLE: Record<Verdict, { border: string; text: string; bg: string; soft: string }> = {
  clear: {
    border: "border-pass/30",
    text: "text-pass",
    bg: "from-pass/10 via-white to-white",
    soft: "bg-pass/10 text-pass",
  },
  recheck: {
    border: "border-amber/30",
    text: "text-amber",
    bg: "from-amber/10 via-white to-white",
    soft: "bg-amber/10 text-amber",
  },
  hold: {
    border: "border-redline/30",
    text: "text-redline",
    bg: "from-redline/10 via-white to-white",
    soft: "bg-redline/10 text-redline",
  },
};

function VerdictIcon({ verdict }: { verdict: Verdict }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-8 w-8"
    >
      {verdict === "clear" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12 2.5 2.5L16 9" />
        </>
      )}
      {verdict === "recheck" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v4" />
          <path d="M12 16h.01" />
        </>
      )}
      {verdict === "hold" && (
        <>
          <path d="M10.3 3.7 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z" />
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
        </>
      )}
    </svg>
  );
}

export function Stamp({
  verdict,
  summary,
  market,
  platform,
  engineBadge,
  confidence,
  actions,
}: {
  verdict: Verdict;
  summary: string;
  market: Market;
  platform: Platform;
  engineBadge?: ReactNode;
  confidence?: number;
  actions?: ReactNode;
}) {
  const style = STYLE[verdict];
  return (
    <section
      aria-labelledby="report-verdict-title"
      className={`relative overflow-hidden rounded-3xl border bg-gradient-to-br p-5 shadow-sm sm:p-6 ${style.border} ${style.bg}`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full border border-current opacity-[0.06]" />
      <div className="relative grid gap-5 sm:grid-cols-[150px_minmax(0,1fr)] sm:items-center">
        <div className={`flex min-h-32 flex-col items-center justify-center rounded-2xl border bg-desk-100/90 px-4 py-5 ${style.border}`}>
          <span className="font-mono text-[10px] tracking-[0.2em] text-desk-500">CUSTOMS</span>
          <span className={`mt-3 flex items-center gap-2 text-3xl font-bold tracking-[0.08em] ${style.text}`}>
            <VerdictIcon verdict={verdict} />
            {VERDICT_LABEL[verdict]}
          </span>
          <span className={`mt-3 rounded-full px-2.5 py-1 text-[11px] font-medium ${style.soft}`}>
            {verdict === "clear" ? "可发布" : verdict === "recheck" ? "需补检" : "暂缓发布"}
          </span>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="report-verdict-title" className={`text-xl font-bold tracking-tight ${style.text}`}>
                  通关章 / {VERDICT_LABEL[verdict]}
                </h2>
                {engineBadge}
              </div>
              <p className="mt-1 text-xs text-desk-500">
                本次口径：{MARKET_LABEL[market]} / {PLATFORM_LABEL[platform]}
              </p>
            </div>
            {actions}
          </div>
          <p className="mt-2 text-sm text-desk-700">{VERDICT_NOTE[verdict]}</p>
          <p className="mt-3 text-base leading-7 text-desk-900">{summary}</p>
          {confidence !== undefined && (
            <p className="mt-3 text-xs text-desk-500">
              整体置信度{" "}
              <strong className="mono-num text-sm text-desk-900">{Math.round(confidence * 100)}%</strong>
              <span className="ml-2">按雷点严重度加权，供人工复核</span>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
