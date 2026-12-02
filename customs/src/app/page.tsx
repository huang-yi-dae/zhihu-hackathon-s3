import Link from "next/link";
import { sampleSummaries } from "@/lib/data/samples";
import { fetchHotRisks, isZhihuCliEnabled } from "@/lib/zhihu/client";
import {
  MARKET_LABEL,
  PLATFORM_LABEL,
  VERDICT_LABEL,
  type Verdict,
} from "@/lib/analysis/types";

export const dynamic = "force-dynamic";

const VERDICT_STYLE: Record<Verdict, string> = {
  clear: "border-pass-600 text-pass-600",
  recheck: "border-check-600 text-check-600",
  hold: "border-hold-600 text-hold-600",
};

export default async function HomePage() {
  const hotRisks = await fetchHotRisks();
  const cards = sampleSummaries();
  const source = isZhihuCliEnabled() ? "知乎 CLI" : "内置演示数据";

  return (
    <div className="space-y-6">
      <section className="paper-card px-5 py-8 sm:px-8 sm:py-10">
        <p className="text-xs tracking-[0.3em] text-stamp-600">今日关口</p>
        <h1 className="mt-3 text-2xl font-semibold leading-snug text-ink-900 sm:text-3xl">
          把文案送进日 · 韩 · 东南亚的文化海关
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-ink-700">
          粘贴推广文案或对外话术，选好市场与平台，拿到通关章（放行 / 补检 / 扣关）、
          带原文引用的雷点清单、可直接发布的本地化定稿，以及可复核的依据。
          无需登录，没有 LLM key 也能完整跑完。
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/inspect"
            className="border border-stamp-600 bg-stamp-600 px-5 py-2 text-sm text-paper-50 transition-opacity hover:opacity-90"
          >
            送检我的文案
          </Link>
          <Link
            href="/mine"
            className="border hairline px-5 py-2 text-sm text-ink-800 transition-colors hover:bg-paper-100"
          >
            查看我的关册
          </Link>
        </div>
      </section>

      <section className="paper-card px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-ink-900">今日雷区</h2>
          <span className="text-xs text-ink-500">来源：{source}</span>
        </div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {hotRisks.map((item) => (
            <li key={item.id} className="border hairline px-3.5 py-3">
              <div className="flex items-center gap-2">
                <span className="border border-ink-500 px-1.5 py-0.5 text-[11px] text-ink-500">
                  {MARKET_LABEL[item.market]}
                </span>
              </div>
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="mt-2 block text-sm text-ink-900 underline decoration-paper-200 underline-offset-4 hover:decoration-stamp-500"
              >
                {item.title}
              </a>
              <p className="mt-1.5 text-xs leading-6 text-ink-700">{item.note}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="paper-card px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-ink-900">演示样本</h2>
          <span className="mono-num text-xs text-ink-500">
            3 市场 × 平台分散，共 {cards.length} 条
          </span>
        </div>
        <p className="mt-1 text-xs text-ink-500">
          点开即走演示报告（engine=demo）；改动文案后会自动切回规则引擎判定。
        </p>
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {cards.map((card) => (
            <li key={card.id}>
              <Link
                href={`/inspect?sample=${card.id}`}
                className="block h-full border hairline px-3.5 py-3 transition-colors hover:border-ink-700 hover:bg-paper-100/50"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`border px-1.5 py-0.5 text-[11px] ${VERDICT_STYLE[card.verdict]}`}
                  >
                    {VERDICT_LABEL[card.verdict]}
                  </span>
                  <span className="text-[11px] text-ink-500">
                    {MARKET_LABEL[card.defaultMarket]} ·{" "}
                    {PLATFORM_LABEL[card.defaultPlatform]}
                  </span>
                  <span className="mono-num ml-auto text-[11px] text-ink-500">
                    {card.riskCount} 条雷点
                  </span>
                </div>
                <p className="mt-2 text-sm font-medium text-ink-900">
                  {card.title}
                </p>
                <p className="mt-1.5 line-clamp-2 text-xs leading-6 text-ink-700">
                  {card.text}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
