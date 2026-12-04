import type { Market, Platform, Verdict } from "@/lib/analysis/types";
import { MARKET_LABEL, PLATFORM_LABEL, VERDICT_LABEL, VERDICT_NOTE } from "@/lib/analysis/types";

const STYLE: Record<Verdict, { ring: string; text: string; bg: string }> = {
  clear: {
    ring: "border-pass text-pass",
    text: "text-pass",
    bg: "bg-pass/5",
  },
  recheck: {
    ring: "border-amber text-amber",
    text: "text-amber",
    bg: "bg-amber/5",
  },
  hold: {
    ring: "border-redline text-redline",
    text: "text-redline",
    bg: "bg-redline/5",
  },
};

export function Stamp({
  verdict,
  summary,
  market,
  platform,
  engineBadge,
}: {
  verdict: Verdict;
  summary: string;
  market: Market;
  platform: Platform;
  engineBadge?: React.ReactNode;
}) {
  const style = STYLE[verdict];
  return (
    <section className={`panel ${style.bg} p-5 sm:p-6`}>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className={`flex h-28 w-40 shrink-0 flex-col items-center justify-center border-2 ${style.ring} bg-white`}>
          <span className="font-mono text-xs tracking-[0.14em]">CUSTOMS</span>
          <span className="mt-1 flex items-center gap-2 text-2xl font-bold tracking-[0.12em]">
            <span className="signal-dot" />
            {VERDICT_LABEL[verdict]}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className={`text-lg font-bold ${style.text}`}>通关章 / {VERDICT_LABEL[verdict]}</h2>
            {engineBadge}
          </div>
          <p className="mt-1 text-xs text-desk-500">本次口径：{MARKET_LABEL[market]} / {PLATFORM_LABEL[platform]}</p>
          <p className="mt-1 text-sm text-desk-500">{VERDICT_NOTE[verdict]}</p>
          <p className="mt-3 text-base leading-7 text-desk-700">{summary}</p>
        </div>
      </div>
    </section>
  );
}
