"use client";

import {
  MARKETS,
  MARKET_LABEL,
  PLATFORMS,
  PLATFORM_LABEL,
  type Market,
  type Platform,
} from "@/lib/analysis/types";

const PILL = "min-h-10 border px-3 text-sm transition disabled:cursor-not-allowed disabled:opacity-50";
const PILL_ON = "border-desk-900 bg-desk-900 text-white";
const PILL_OFF = "border-desk-300 text-desk-700 hover:border-desk-900 hover:text-desk-900";

/** 核心闭环第 4 步「换市场再过」：读完报告直接点选即可重查，不必回到表单。 */
export function ReinspectBar({
  market,
  platform,
  loading,
  onRerun,
}: {
  market: Market;
  platform: Platform;
  loading: boolean;
  onRerun: (market: Market, platform: Platform) => void;
}) {
  return (
    <section className="panel p-5 sm:p-6" aria-busy={loading}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-desk-900 pb-3">
        <div>
          <p className="font-mono text-xs tracking-[0.1em] text-redline">RE-CHECK</p>
          <h2 className="mt-1 text-base font-bold text-desk-900">换市场或平台再过一关</h2>
        </div>
        <p className="text-xs text-desk-500">
          {loading ? "查验中…" : "沿用当前文案，点选即重查"}
        </p>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="换市场再过">
        <span className="mr-1 text-xs text-desk-500">市场</span>
        {MARKETS.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={market === item}
            disabled={loading}
            onClick={() => onRerun(item, platform)}
            className={`${PILL} ${market === item ? PILL_ON : PILL_OFF}`}
          >
            {MARKET_LABEL[item]}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="换平台再过">
        <span className="mr-1 text-xs text-desk-500">平台</span>
        {PLATFORMS.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={platform === item}
            disabled={loading}
            onClick={() => onRerun(market, item)}
            className={`${PILL} ${platform === item ? PILL_ON : PILL_OFF}`}
          >
            {PLATFORM_LABEL[item]}
          </button>
        ))}
      </div>
    </section>
  );
}
