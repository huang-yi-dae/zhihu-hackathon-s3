import type { CopyTemplate } from "@/lib/templates";
import { MARKET_LABEL, PLATFORM_LABEL } from "@/lib/analysis/types";

export function TemplateCard({
  template,
  pendingId,
  onUse,
}: {
  template: CopyTemplate;
  pendingId: string | null;
  onUse: (template: CopyTemplate) => void;
}) {
  const pending = pendingId === template.id;

  return (
    <article className="card flex h-full flex-col p-5 transition-shadow duration-200 hover:shadow-lift sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="badge badge-brand">{MARKET_LABEL[template.market]}</span>
        <span className="badge badge-neutral">{PLATFORM_LABEL[template.platform]}</span>
        <span className="mono-num ml-auto text-[10px] text-muted-foreground">{template.placeholders.length} 待替换项</span>
      </div>

      <h2 className="mt-4 text-lg font-bold leading-7 text-ink">{template.title}</h2>
      <p className="mt-1 text-xs font-semibold text-brand">{template.goal}</p>
      <p className="mt-3 text-sm leading-7 text-muted-foreground">{template.summary}</p>

      <div className="mt-4 rounded-control border border-border bg-paper p-3.5">
        <p className="eyebrow text-[9px] text-muted-foreground">TEMPLATE PREVIEW</p>
        <p className="mt-2 line-clamp-3 whitespace-pre-line text-xs leading-6 text-desk-700">{template.text}</p>
      </div>

      {template.placeholders.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {template.placeholders.slice(0, 4).map((placeholder) => (
            <span key={placeholder} className="badge badge-neutral">{placeholder}</span>
          ))}
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-5">
        {template.riskTags.slice(0, 2).map((tag) => (
          <span key={tag} className="badge badge-warning">{tag}</span>
        ))}
      </div>

      <button
        type="button"
        onClick={() => onUse(template)}
        disabled={pending}
        className="btn btn-secondary mt-5 w-full"
        aria-label={`用此模板：${template.title}`}
      >
        {pending ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand/25 border-t-brand" aria-hidden="true" />
            正在进入审校台…
          </>
        ) : (
          <>
            用此模板
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
              <path d="M4 10h11M11 6l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </>
        )}
      </button>
    </article>
  );
}
