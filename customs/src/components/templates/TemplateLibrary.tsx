"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { copyTemplates, type CopyTemplate } from "@/lib/templates";
import { saveQuickDraft, type QuickDraft } from "@/components/home/QuickInspectForm";
import {
  isMarket,
  isPlatform,
  MARKETS,
  MARKET_LABEL,
  PLATFORMS,
  PLATFORM_LABEL,
  type Market,
  type Platform,
} from "@/lib/analysis/types";
import { TemplateCard } from "./TemplateCard";

type MarketFilter = Market | "all";
type PlatformFilter = Platform | "all";

export function filterCopyTemplates(
  templates: readonly CopyTemplate[],
  query: string,
  market: MarketFilter,
  platform: PlatformFilter,
): CopyTemplate[] {
  const keyword = query.trim().toLocaleLowerCase();
  return templates.filter((template) => {
    if (market !== "all" && template.market !== market) return false;
    if (platform !== "all" && template.platform !== platform) return false;
    if (!keyword) return true;
    const haystack = [
      template.title,
      template.goal,
      template.summary,
      template.text,
      ...template.riskTags,
      ...template.placeholders,
    ].join(" ").toLocaleLowerCase();
    return haystack.includes(keyword);
  });
}

export function getTemplateInspectHref(): string {
  return "/inspect?quick=1&edit=1";
}

export function templateToQuickDraft(template: CopyTemplate): QuickDraft {
  return {
    text: template.text,
    market: template.market,
    platform: template.platform,
    autoSubmit: false,
  };
}

export function TemplateLibrary() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [market, setMarket] = useState<MarketFilter>("all");
  const [platform, setPlatform] = useState<PlatformFilter>("all");
  const [error, setError] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(
    () => filterCopyTemplates(copyTemplates, query, market, platform),
    [market, platform, query],
  );

  useEffect(() => {
    router.prefetch(getTemplateInspectHref());
  }, [router]);

  useEffect(() => {
    if (isPending) return;
    const timer = setTimeout(() => setPendingId(null), 0);
    return () => clearTimeout(timer);
  }, [isPending]);

  function handleUse(template: CopyTemplate) {
    setError("");
    if (!saveQuickDraft(templateToQuickDraft(template))) {
      setError("浏览器未允许临时存储，无法把模板送进审校台。请开启存储权限后重试。");
      return;
    }
    setPendingId(template.id);
    startTransition(() => router.push(getTemplateInspectHref()));
  }

  function resetFilters() {
    setQuery("");
    setMarket("all");
    setPlatform("all");
  }

  const marketCount = new Set(copyTemplates.map((template) => template.market)).size;
  const platformCount = new Set(copyTemplates.map((template) => template.platform)).size;

  return (
    <div>
      <section className="hero-grid py-5 sm:py-8">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand-dark">
            <span className="signal-dot" />
            SCENARIO LIBRARY
          </div>
          <h1 className="mt-6 font-display text-[clamp(2.25rem,5vw,3.75rem)] font-extrabold leading-[1.12] tracking-[-0.05em] text-ink">
            从场景出发，<br className="sm:hidden" />不从空白开始。
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-desk-700">
            选择目标市场、平台与使用场景，把模板文本直接送进审校台。替换占位内容后，即可得到雷点、依据与本地化定稿。
          </p>
        </div>
        <div className="mt-7 flex flex-wrap gap-2 text-xs text-muted-foreground">
          <span className="badge badge-neutral">{copyTemplates.length} 个场景模板</span>
          <span className="badge badge-neutral">{marketCount} 个市场</span>
          <span className="badge badge-neutral">{platformCount} 种平台调性</span>
        </div>
      </section>

      <section aria-label="模板筛选" className="panel mt-2 p-4 sm:p-5">
        <div className="grid gap-3 lg:grid-cols-[1fr_180px_180px]">
          <div>
            <label htmlFor="template-search" className="sr-only">搜索模板</label>
            <div className="relative">
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground">
                <circle cx="9" cy="9" r="5.5" stroke="currentColor" strokeWidth="1.6" />
                <path d="m13 13 3.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <input
                id="template-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索场景、目标或风险点…"
                className="input pl-10"
              />
            </div>
          </div>
          <div>
            <label htmlFor="template-market" className="sr-only">按市场筛选</label>
            <select id="template-market" value={market} onChange={(event) => {
              const value = event.target.value;
              if (value === "all" || isMarket(value)) setMarket(value);
            }} className="select">
              <option value="all">全部市场</option>
              {MARKETS.map((item) => <option key={item} value={item}>{MARKET_LABEL[item]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="template-platform" className="sr-only">按平台筛选</label>
            <select id="template-platform" value={platform} onChange={(event) => {
              const value = event.target.value;
              if (value === "all" || isPlatform(value)) setPlatform(value);
            }} className="select">
              <option value="all">全部平台</option>
              {PLATFORMS.map((item) => <option key={item} value={item}>{PLATFORM_LABEL[item]}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <p aria-live="polite" className="text-xs text-muted-foreground">找到 <span className="mono-num font-semibold text-ink">{filtered.length}</span> 个模板</p>
          {(query || market !== "all" || platform !== "all") && (
            <button type="button" onClick={resetFilters} className="inline-flex min-h-11 items-center rounded-control px-2 text-xs font-semibold text-brand transition hover:bg-brand-soft">
              清除筛选
            </button>
          )}
        </div>
      </section>

      {error && (
        <p role="alert" className="mt-4 rounded-control border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger">{error}</p>
      )}

      <section aria-label="模板结果" className="mt-6">
        {filtered.length === 0 ? (
          <div className="panel flex flex-col items-center px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand-dark">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6">
                <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.6" />
                <path d="m15.5 15.5 4 4M8 10.5h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </span>
            <h2 className="mt-4 text-lg font-bold text-ink">没有匹配的模板</h2>
            <p className="mt-2 max-w-md text-sm leading-7 text-muted-foreground">试试更短的关键词，或清除市场与平台筛选。</p>
            <button type="button" onClick={resetFilters} className="btn btn-secondary mt-5">查看全部模板</button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((template) => (
              <TemplateCard
                key={template.id}
                template={template}
                pendingId={pendingId}
                onUse={handleUse}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
