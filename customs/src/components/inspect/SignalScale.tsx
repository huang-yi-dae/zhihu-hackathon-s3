import type { Risk, Severity } from "@/lib/analysis/types";

const LEVELS: { key: Severity; label: string; color: string }[] = [
  { key: "high", label: "高危", color: "bg-redline" },
  { key: "medium", label: "中风险", color: "bg-amber" },
  { key: "low", label: "提示", color: "bg-desk-500" },
];

export function SignalScale({ risks }: { risks: Risk[] }) {
  const max = Math.max(1, ...LEVELS.map(({ key }) => risks.filter((risk) => risk.severity === key).length));
  const total = risks.length;

  return (
    <section className="panel grid gap-4 p-5 sm:grid-cols-[0.7fr_1.3fr] sm:items-center sm:p-6">
      <div>
        <p className="font-mono text-xs tracking-[0.1em] text-redline">SIGNAL / 风险信号</p>
        <h2 className="mt-1 text-base font-bold text-desk-900">本次审校刻度</h2>
        <p className="mt-1 text-xs text-desk-500">
          {total === 0 ? "本次未命中雷点，刻度为空。" : "只数雷点，不打分。"}
        </p>
      </div>
      <div className="space-y-2" aria-label={`高危 ${risks.filter((r) => r.severity === "high").length} 条，中风险 ${risks.filter((r) => r.severity === "medium").length} 条，提示 ${risks.filter((r) => r.severity === "low").length} 条`}>
        {LEVELS.map((level) => {
          const count = risks.filter((risk) => risk.severity === level.key).length;
          return (
            <div key={level.key} className="grid grid-cols-[48px_1fr_24px] items-center gap-3">
              <span className="text-xs text-desk-700">{level.label}</span>
              <div className="h-2 bg-desk-200">
                <div
                  className={`h-full ${level.color}`}
                  style={{ width: count === 0 ? 0 : `${Math.max(4, (count / max) * 100)}%` }}
                />
              </div>
              <span className="mono-num text-right text-xs text-desk-700">{count}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
