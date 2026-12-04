import type { Engine, Evidence, EvidenceSource } from "@/lib/analysis/types";

const SOURCE_NOTE: Record<EvidenceSource, string> = {
  live: "依据来自知乎与全网搜索，供人工复核。",
  partial: "部分依据来自实时搜索，其余为内置示例，供人工复核。",
  mock: "本次未取得实时搜索结果，以下为内置示例依据。",
};

function sourceNote(engine: Engine, source: EvidenceSource | undefined): string {
  const resolved = source ?? "mock";
  if (engine !== "demo") return SOURCE_NOTE[resolved];
  if (resolved === "live") return "演示报告；依据来自实时搜索，供人工复核。";
  if (resolved === "partial") return "演示报告；部分依据来自实时搜索，其余为内置示例。";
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
    <section className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-desk-900 pb-3">
        <h2 className="text-base font-bold text-desk-900">依据</h2>
        <span className="text-xs text-desk-500">{sourceNote(engine, evidenceSource)}</span>
      </div>
      {evidence.length === 0 ? (
        <p className="mt-4 text-sm text-desk-700">本次未取得依据条目。</p>
      ) : (
        <ul className="mt-2 divide-y divide-desk-300">
          {evidence.map((item, index) => (
            <li key={`${item.url}-${index}`} className="py-3">
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="break-words text-sm text-desk-900 underline decoration-desk-300 underline-offset-4 hover:decoration-redline"
              >
                {item.title}
              </a>
              <p className="mt-1 break-words text-xs text-desk-500">
                {item.via === "zhihu" ? "知乎" : "全网"}
                {item.author ? ` / ${item.author}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
