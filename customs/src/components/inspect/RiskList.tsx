import type { Risk, Severity } from "@/lib/analysis/types";
import { SEVERITY_LABEL } from "@/lib/analysis/types";

const SEVERITY_STYLE: Record<Severity, { text: string; soft: string; border: string; accent: string }> = {
  high: {
    text: "text-redline",
    soft: "bg-redline/5",
    border: "border-redline/25",
    accent: "border-l-redline",
  },
  medium: {
    text: "text-amber",
    soft: "bg-amber/5",
    border: "border-amber/25",
    accent: "border-l-amber",
  },
  low: {
    text: "text-desk-500",
    soft: "bg-desk-200",
    border: "border-desk-300",
    accent: "border-l-desk-500",
  },
};

function categoryOf(reason: string): string | null {
  return reason.match(/^\s*\[([^\]]+)\]/)?.[1] ?? null;
}

function SeverityIcon({ severity }: { severity: Severity }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      {severity === "high" && (
        <>
          <path d="M10.3 3.7 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z" />
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
        </>
      )}
      {severity === "medium" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v4" />
          <path d="M12 16h.01" />
        </>
      )}
      {severity === "low" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5" />
          <path d="M12 8h.01" />
        </>
      )}
    </svg>
  );
}

export function RiskList({ risks }: { risks: Risk[] }) {
  return (
    <section aria-labelledby="risk-list-title" className="min-w-0">
      <div className="mb-3 flex items-baseline justify-between gap-3 px-1">
        <h2 id="risk-list-title" className="text-base font-bold text-desk-900">风险卡</h2>
        <span className="mono-num text-xs text-desk-500">共 {risks.length} 条</span>
      </div>

      {risks.length === 0 ? (
        <div className="rounded-2xl border border-pass/25 bg-pass/5 p-5">
          <p className="font-semibold text-pass">未命中已知风险</p>
          <p className="mt-1 text-sm leading-6 text-desk-700">
            发布前仍建议人工复核数据、授权、售后与平台披露口径。
          </p>
        </div>
      ) : (
        <ol className="space-y-3">
          {risks.map((risk, index) => {
            const category = categoryOf(risk.reason);
            const style = SEVERITY_STYLE[risk.severity];
            const confidence = Math.round(risk.confidence * 100);
            return (
              <li key={`${risk.id}-${index}`} id={`risk-${index + 1}`} className="risk-card scroll-mt-24">
                <article
                  aria-labelledby={`risk-title-${index + 1}`}
                  className={`rounded-2xl border border-l-4 bg-desk-100 p-4 shadow-sm sm:p-5 ${style.border} ${style.accent}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="mono-num text-xs text-desk-500">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${style.soft} ${style.border} ${style.text}`}>
                          <SeverityIcon severity={risk.severity} />
                          {SEVERITY_LABEL[risk.severity]}
                        </span>
                        {category && (
                          <span className="rounded-full bg-desk-200 px-2.5 py-1 text-xs text-desk-700">
                            {category}
                          </span>
                        )}
                      </div>
                      <h3 id={`risk-title-${index + 1}`} className="mt-3 text-base font-bold leading-6 text-desk-900">
                        {category ?? `风险点 ${index + 1}`}
                      </h3>
                    </div>
                    <div className="min-w-28 rounded-xl bg-desk-50 px-3 py-2 text-right" aria-label={`置信度 ${confidence}%`}>
                      <p className="text-[11px] text-desk-500">置信度</p>
                      <p className={`mono-num text-lg font-bold ${style.text}`}>{confidence}%</p>
                    </div>
                  </div>

                  <blockquote className="mt-4 rounded-xl border border-desk-200 bg-desk-50 px-3 py-2.5 text-sm leading-6 text-desk-900">
                    <span className="mb-1 block font-mono text-[10px] tracking-[0.12em] text-desk-500">原文引用</span>
                    {risk.quote || "未提供原文引用"}
                  </blockquote>

                  <div className="mt-4 space-y-3 text-sm leading-6">
                    <div>
                      <p className="text-xs font-semibold text-desk-500">原因</p>
                      <p className="mt-1 break-words text-desk-700">
                        {risk.reason.replace(/^\s*\[[^\]]+\]\s*/, "")}
                      </p>
                    </div>
                    <div className="rounded-xl bg-pass/5 px-3 py-2.5">
                      <p className="text-xs font-semibold text-pass">建议改法</p>
                      <p className="mt-1 break-words text-desk-900">{risk.fix}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-desk-200 pt-3">
                    <span className="mr-1 text-xs text-desk-500">关联依据</span>
                    {risk.evidenceIds.length ? (
                      risk.evidenceIds.map((evidenceId, evidenceIndex) => (
                        <a
                          key={evidenceId}
                          href={`#evidence-${evidenceId}`}
                          aria-label={`查看第 ${evidenceIndex + 1} 条依据`}
                          className="inline-flex min-h-8 items-center rounded-full border border-desk-300 bg-desk-50 px-2.5 text-xs text-desk-700 transition hover:border-redline/40 hover:bg-redline/5 hover:text-redline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-redline"
                        >
                          依据 {evidenceIndex + 1}
                        </a>
                      ))
                    ) : (
                      <span className="text-xs text-desk-500">暂无关联依据，请人工复核</span>
                    )}
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
