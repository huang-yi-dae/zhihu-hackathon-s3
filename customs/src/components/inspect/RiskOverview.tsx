import type { Risk, Severity } from "@/lib/analysis/types";

const LEVELS: {
  key: Severity;
  label: string;
  hint: string;
  icon: "alert" | "warning" | "info";
  text: string;
  soft: string;
  border: string;
}[] = [
  {
    key: "high",
    label: "高危",
    hint: "优先处理",
    icon: "alert",
    text: "text-redline",
    soft: "bg-redline/5",
    border: "border-redline/25",
  },
  {
    key: "medium",
    label: "中风险",
    hint: "调整后再发",
    icon: "warning",
    text: "text-amber",
    soft: "bg-amber/5",
    border: "border-amber/25",
  },
  {
    key: "low",
    label: "提示",
    hint: "发布前核对",
    icon: "info",
    text: "text-desk-500",
    soft: "bg-desk-200",
    border: "border-desk-300",
  },
];

function SeverityIcon({ kind }: { kind: "alert" | "warning" | "info" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      {kind === "alert" && (
        <>
          <path d="M10.3 3.7 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z" />
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
        </>
      )}
      {kind === "warning" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v4" />
          <path d="M12 16h.01" />
        </>
      )}
      {kind === "info" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5" />
          <path d="M12 8h.01" />
        </>
      )}
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-7 w-7"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 2.5 2.5L16 9" />
    </svg>
  );
}

function categoryOf(risk: Risk): string {
  return risk.reason.match(/^\s*\[([^\]]+)\]/)?.[1] ?? "未分类";
}

export function RiskOverview({ risks }: { risks: Risk[] }) {
  const counts = LEVELS.map((level) => ({
    ...level,
    count: risks.filter((risk) => risk.severity === level.key).length,
  }));
  const categoryCounts = [...risks.reduce((map, risk) => {
    const category = categoryOf(risk);
    map.set(category, (map.get(category) ?? 0) + 1);
    return map;
  }, new Map<string, number>())]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN"));
  const maxCategoryCount = Math.max(1, ...categoryCounts.map(([, count]) => count));
  const topHighRisks = risks
    .map((risk, index) => ({ risk, index }))
    .filter(({ risk }) => risk.severity === "high")
    .sort((a, b) => b.risk.confidence - a.risk.confidence)
    .slice(0, 3);

  return (
    <section
      id="risk-overview"
      aria-labelledby="risk-overview-title"
      className="rounded-3xl border border-desk-300 bg-desk-100 p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] tracking-[0.16em] text-redline">RISK OVERVIEW</p>
          <h2 id="risk-overview-title" className="mt-1 text-xl font-bold tracking-tight text-desk-900">
            风险总览
          </h2>
        </div>
        <p className="text-xs text-desk-500">颜色与文字同时标识，数字可辅助定位风险卡</p>
      </div>

      {risks.length === 0 ? (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-pass/25 bg-pass/5 p-4 text-pass">
          <CheckIcon />
          <div>
            <p className="font-semibold">暂未命中已知风险</p>
            <p className="mt-1 text-sm leading-6 text-desk-700">
              发布前仍建议人工复核数据、授权、售后与平台披露口径。
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {counts.map((level) => (
              <div
                key={level.key}
                className={`rounded-2xl border p-4 ${level.soft} ${level.border}`}
                role="group"
                aria-label={`${level.label} ${level.count} 条`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className={`inline-flex items-center gap-2 text-sm font-semibold ${level.text}`}>
                    <SeverityIcon kind={level.icon} />
                    {level.label}
                  </span>
                  <span className={`mono-num text-3xl font-bold leading-none ${level.text}`}>
                    {level.count}
                  </span>
                </div>
                <p className="mt-2 text-xs text-desk-500">{level.hint}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-desk-900">类别分布</h3>
                <span className="text-xs text-desk-500">共 {categoryCounts.length} 类</span>
              </div>
              {categoryCounts.length > 0 ? (
                <ul className="mt-3 space-y-2.5">
                  {categoryCounts.map(([category, count]) => (
                    <li key={category}>
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="truncate text-desk-700">{category}</span>
                        <span className="mono-num shrink-0 text-desk-500">{count}</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-desk-200" aria-hidden="true">
                        <div
                          className="h-full rounded-full bg-desk-700"
                          style={{ width: `${Math.max(8, (count / maxCategoryCount) * 100)}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-desk-500">暂无类别信息。</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-desk-900">Top 3 高危</h3>
                <span className="text-xs text-desk-500">点击定位风险卡</span>
              </div>
              {topHighRisks.length > 0 ? (
                <ol className="mt-3 space-y-2">
                  {topHighRisks.map(({ risk, index }) => (
                    <li key={`${risk.id}-${index}`}>
                      <a
                        href={`#risk-${index + 1}`}
                        className="group flex min-h-11 items-center gap-3 rounded-xl border border-desk-300 bg-desk-50 px-3 py-2 transition hover:border-redline/40 hover:bg-redline/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-redline"
                        aria-label={`定位第 ${index + 1} 条高危风险：${categoryOf(risk)}`}
                      >
                        <span className="mono-num text-xs text-redline">{String(index + 1).padStart(2, "0")}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-desk-900">
                            {categoryOf(risk)}
                          </span>
                          <span className="block truncate text-xs text-desk-500">{risk.quote}</span>
                        </span>
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-4 w-4 shrink-0 text-desk-500 transition group-hover:text-redline"
                        >
                          <path d="M7 17 17 7" />
                          <path d="M7 7h10v10" />
                        </svg>
                      </a>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-3 rounded-xl border border-desk-300 bg-desk-50 px-3 py-4 text-sm text-desk-500">
                  暂无高危风险，仍请处理中风险与提示项。
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
