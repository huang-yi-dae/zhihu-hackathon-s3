import type { Evidence } from "@/lib/analysis/types";

export function EvidenceList({ evidence }: { evidence: Evidence[] }) {
  return (
    <section className="panel p-5 sm:p-6">
      <h2 className="border-b border-desk-900 pb-3 text-base font-bold text-desk-900">依据</h2>
      <p className="mt-3 text-xs leading-6 text-desk-500">
        知乎搜索与公开资料线索，供人工复核；未接入知乎 CLI 时为内置演示依据。
      </p>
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
                className="text-sm text-desk-900 underline decoration-desk-300 underline-offset-4 hover:decoration-redline"
              >
                {item.title}
              </a>
              <p className="mt-1 text-xs text-desk-500">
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
