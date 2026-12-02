import type { Risk, Severity } from "@/lib/analysis/types";
import { SEVERITY_LABEL } from "@/lib/analysis/types";

const SEVERITY_STYLE: Record<Severity, string> = {
  high: "border-hold-600 text-hold-600",
  medium: "border-check-600 text-check-600",
  low: "border-ink-500 text-ink-500",
};

export function RiskList({ risks }: { risks: Risk[] }) {
  return (
    <section className="paper-card px-5 py-5 sm:px-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold text-ink-900">雷点清单</h2>
        <span className="mono-num text-xs text-ink-500">
          共 {risks.length} 条
        </span>
      </div>

      {risks.length === 0 ? (
        <p className="mt-4 text-sm text-ink-700">
          未命中已知雷点。发布前仍建议人工核对数据、授权与售后口径。
        </p>
      ) : (
        <ol className="mt-4 space-y-4">
          {risks.map((risk, index) => (
            <li key={`${risk.id}-${index}`} className="border-t hairline pt-4 first:border-t-0 first:pt-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="mono-num text-xs text-ink-500">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span
                  className={`border px-1.5 py-0.5 text-[11px] ${SEVERITY_STYLE[risk.severity]}`}
                >
                  {SEVERITY_LABEL[risk.severity]}
                </span>
                <span className="text-[11px] text-ink-500">{risk.id}</span>
              </div>
              <blockquote className="mt-2 border-l-2 border-stamp-500 bg-paper-100/60 px-3 py-2 text-sm text-ink-900">
                {risk.quote}
              </blockquote>
              <p className="mt-2 text-sm leading-6 text-ink-700">{risk.reason}</p>
              <p className="mt-1.5 text-sm leading-6 text-pass-600">
                改法：{risk.fix}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
