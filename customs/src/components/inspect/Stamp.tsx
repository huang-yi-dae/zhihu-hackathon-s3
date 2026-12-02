import type { Verdict } from "@/lib/analysis/types";
import { VERDICT_LABEL, VERDICT_NOTE } from "@/lib/analysis/types";

const STYLE: Record<Verdict, { ring: string; text: string; bg: string }> = {
  clear: {
    ring: "text-pass-600",
    text: "text-pass-600",
    bg: "bg-pass-600/5",
  },
  recheck: {
    ring: "text-check-600",
    text: "text-check-600",
    bg: "bg-check-600/5",
  },
  hold: {
    ring: "text-hold-600",
    text: "text-hold-600",
    bg: "bg-hold-600/5",
  },
};

export function Stamp({
  verdict,
  summary,
  engineBadge,
}: {
  verdict: Verdict;
  summary: string;
  engineBadge?: React.ReactNode;
}) {
  const style = STYLE[verdict];
  return (
    <section className={`paper-card ${style.bg} px-5 py-5 sm:px-6`}>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div
          className={`stamp-ring ${style.ring} flex h-24 w-24 shrink-0 flex-col items-center justify-center`}
        >
          <span className="text-[10px] tracking-[0.2em]">CUSTOMS</span>
          <span className="mt-1 text-xl font-semibold tracking-[0.2em]">
            {VERDICT_LABEL[verdict]}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className={`text-base font-semibold ${style.text}`}>
              通关章 · {VERDICT_LABEL[verdict]}
            </h2>
            {engineBadge}
          </div>
          <p className="mt-1 text-xs text-ink-500">{VERDICT_NOTE[verdict]}</p>
          <p className="mt-3 text-sm leading-7 text-ink-800">{summary}</p>
        </div>
      </div>
    </section>
  );
}
