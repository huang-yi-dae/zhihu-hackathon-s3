import type { Engine, Evidence, EvidenceSource } from "@/lib/analysis/types";

const SOURCE_NOTE: Record<EvidenceSource, string> = {
  live: "依据来自知乎与全网搜索，供人工复核。",
  partial: "部分依据来自实时搜索，其余为内置示例，供人工复核。",
  mock: "本次未取得实时搜索结果，以下为内置示例依据。",
};

function sourceNote(engine: Engine, source: EvidenceSource | undefined): string {
  const resolved = source ?? "mock";
  if (engine !== "demo") return SOURCE_NOTE[resolved];
  return "演示报告的内置示例依据，供人工复核。";
}

export function EvidenceList({
  evidence,
  engine,
  evidenceSource,
}: {
  evidence: Evidence[];
  engine: Engine;
  evidenceSource?: EvidenceSource;
}) {
  return (
    <section aria-labelledby="evidence-list-title" className="rounded-2xl border border-desk-300 bg-desk-100 p-4 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-desk-200 pb-3">
        <h2 id="evidence-list-title" className="text-base font-bold text-desk-900">依据</h2>
        <span className="mono-num text-xs text-desk-500">{evidence.length} 条</span>
      </div>
      <p className="mt-2 text-xs leading-5 text-desk-500">{sourceNote(engine, evidenceSource)}</p>
      {evidence.length === 0 ? (
        <p className="mt-4 rounded-xl bg-desk-50 px-3 py-3 text-sm leading-6 text-desk-700">
          暂无可引用依据；请人工复核后再发布。
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-desk-200">
          {evidence.map((item, index) => (
            <li
              key={`${item.id}-${index}`}
              id={`evidence-${item.id}`}
              className="evidence-item scroll-mt-24 py-3"
            >
              <div className="flex items-start gap-3">
                <span className="mono-num mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-desk-100 text-[10px] text-desk-500">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block break-words text-sm font-medium leading-6 text-desk-900 underline decoration-desk-300 underline-offset-4 transition hover:text-redline hover:decoration-redline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-redline"
                  >
                    {item.title}
                  </a>
                  <p className="mt-1 break-words text-xs text-desk-500">
                    {item.via === "zhihu" ? "知乎" : "全网"}
                    {item.author ? ` / ${item.author}` : ""}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
