import type { Evidence } from "@/lib/analysis/types";

export function EvidenceList({ evidence }: { evidence: Evidence[] }) {
  return (
    <section className="paper-card px-5 py-5 sm:px-6">
      <h2 className="text-base font-semibold text-ink-900">依据</h2>
      <p className="mt-1 text-xs text-ink-500">
        知乎搜索与公开资料线索，供人工复核；未接入知乎 CLI 时为内置演示依据。
      </p>
      {evidence.length === 0 ? (
        <p className="mt-4 text-sm text-ink-700">本次未取得依据条目。</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {evidence.map((item, index) => (
            <li key={`${item.url}-${index}`} className="border-t hairline pt-3 first:border-t-0 first:pt-0">
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-ink-900 underline decoration-paper-200 underline-offset-4 hover:decoration-stamp-500"
              >
                {item.title}
              </a>
              <p className="mt-1 text-xs text-ink-500">
                {item.via === "zhihu" ? "知乎" : "全网"}
                {item.author ? ` · ${item.author}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
