import type { Risk, Severity } from "@/lib/analysis/types";

const LEVELS: { key: Severity; label: string; color: string; text: string }[] = [
  { key: "high", label: "高危", color: "bg-redline", text: "text-redline" },
  { key: "medium", label: "中风险", color: "bg-amber", text: "text-amber" },
  { key: "low", label: "提示", color: "bg-desk-500", text: "text-desk-500" },
];

export function SignalScale({ risks }: { risks: Risk[] }) {
  const counts = LEVELS.map(({ key }) => risks.filter((risk) => risk.severity === key).length);
  const max = Math.max(1, ...counts);
  const total = risks.length;

  return (
    <section aria-labelledby="signal-scale-title" className="rounded-2xl border border-desk-200 bg-desk-50 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.14em] text-redline">SIGNAL</p>
          <h3 id="signal-scale-title" className="mt-1 text-sm font-bold text-desk-900">风险信号刻度</h3>
        </div>
        <span className="mono-num text-xs text-desk-500">{total} 条</span>
      </div>
      <p className="mt-1 text-xs text-desk-500">
        {total === 0 ? "本次未命中雷点，刻度为空。" : "只数雷点，不打分。"}
      </p>
      <div
        className="mt-3 space-y-2"
        role="group"
        aria-label={`高危 ${counts[0]} 条，中风险 ${counts[1]} 条，提示 ${counts[2]} 条`}
      >
        {LEVELS.map((level, index) => {
          const count = counts[index];
          return (
            <div key={level.key} className="grid grid-cols-[48px_1fr_24px] items-center gap-3">
              <span className="text-xs text-desk-700">{level.label}</span>
              <div className="h-2 overflow-hidden rounded-full bg-desk-200" aria-hidden="true">
                <div
                  className={`h-full rounded-full ${level.color}`}
                  style={{ width: count === 0 ? 0 : `${Math.max(8, (count / max) * 100)}%` }}
                />
              </div>
              <span className={`mono-num text-right text-xs font-semibold ${level.text}`}>{count}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
