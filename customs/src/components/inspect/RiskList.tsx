import type { Risk, Severity } from "@/lib/analysis/types";
import { SEVERITY_LABEL } from "@/lib/analysis/types";

const SEVERITY_STYLE: Record<Severity, string> = {
  high: "text-redline",
  medium: "text-amber",
  low: "text-desk-500",
};

/** 从规则理由开头的「[类别]」取出类别短标签，给用户看的是类别而不是规则 id。 */
function categoryOf(reason: string): string | null {
  return reason.match(/^\[([^\]]+)\]/)?.[1] ?? null;
}

export function RiskList({ risks }: { risks: Risk[] }) {
  return (
    <section className="panel p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3 border-b border-desk-900 pb-3">
        <h2 className="text-base font-bold text-desk-900">雷点清单</h2>
        <span className="mono-num text-xs text-desk-500">共 {risks.length} 条</span>
      </div>

      {risks.length === 0 ? (
        <p className="mt-4 text-sm leading-7 text-desk-700">
          未命中已知雷点。发布前仍建议人工核对数据、授权与售后口径。
        </p>
      ) : (
        <ol className="mt-2">
          {risks.map((risk, index) => {
            const category = categoryOf(risk.reason);
            return (
              <li key={`${risk.id}-${index}`} className="border-b border-desk-300 py-4 last:border-b-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mono-num text-xs text-desk-500">{String(index + 1).padStart(2, "0")}</span>
                  <span className={`text-xs font-semibold ${SEVERITY_STYLE[risk.severity]}`}>
                    {SEVERITY_LABEL[risk.severity]}
                  </span>
                  {category && <span className="text-xs text-desk-500">{category}</span>}
                  <span className="mono-num text-xs text-desk-500">
                    置信度 {Math.round(risk.confidence * 100)}%
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-desk-500">关联依据</span>
                  {risk.evidenceIds.length ? (
                    risk.evidenceIds.map((evidenceId) => (
                      <a
                        key={evidenceId}
                        href={`#evidence-${evidenceId}`}
                        className="break-all border border-desk-300 px-2 py-1 font-mono text-[11px] text-desk-700 underline decoration-desk-300 underline-offset-2 hover:border-redline hover:text-redline"
                      >
                        {evidenceId}
                      </a>
                    ))
                  ) : (
                    <span className="text-desk-500">暂无关联依据，请人工复核</span>
                  )}
                </div>
                <blockquote className="mt-2 break-words border-l-2 border-redline bg-desk-50 px-3 py-2 text-sm text-desk-900">
                  {risk.quote}
                </blockquote>
                <p className="mt-2 break-words text-sm leading-6 text-desk-700">{risk.reason.replace(/^\[[^\]]+\]\s*/, "")}</p>
                <p className="mt-1.5 break-words text-sm leading-6 text-pass">改法：{risk.fix}</p>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
