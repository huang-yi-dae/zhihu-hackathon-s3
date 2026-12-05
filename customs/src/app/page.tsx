import Link from "next/link";
import { EditorialFlow } from "@/components/home/EditorialFlow";
import { ReviewDesk } from "@/components/home/ReviewDesk";
import { DEFAULT_SAMPLE_ID, sampleSummaries } from "@/lib/data/samples";
import { fetchHotRisks } from "@/lib/zhihu/client";
import { isLlmConfigured } from "@/lib/llm/client";
import { JAPAN_FIRST_NOTICE, MARKET_LABEL, VERDICT_LABEL, type Verdict } from "@/lib/analysis/types";

export const dynamic = "force-dynamic";

const VERDICT_STYLE: Record<Verdict, string> = {
  clear: "text-pass",
  recheck: "text-amber",
  hold: "text-redline",
};

export default async function HomePage() {
  const hotRisks = await fetchHotRisks();
  const cards = sampleSummaries();
  const liveReady = isLlmConfigured();

  return (
    <div className="space-y-10">
      <section className="grid items-end gap-10 py-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="font-mono text-xs tracking-[0.12em] text-redline">COPY CUSTOMS / EDITORIAL DESK</p>
          <h1 className="mt-4 text-4xl font-black leading-[1.08] tracking-tight text-desk-900 sm:text-5xl lg:text-6xl">
            好文案，<br />先过审校这一关。
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-desk-700">
            把推广文案送进日、韩、东南亚文化关口。先标雷区，再给可发布的本地化定稿，
            并把每一条判断留在原文与依据上。无需登录、无需配置，打开就能完整跑完。
          </p>
          <p className="mt-4 border-l-2 border-redline pl-3 text-xs leading-5 text-desk-500">
            {JAPAN_FIRST_NOTICE}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href={`/inspect?sample=${DEFAULT_SAMPLE_ID}`}
              className="inline-flex min-h-11 items-center justify-center bg-desk-900 px-5 text-sm font-bold text-white transition hover:bg-redline"
            >
              进入过关台
            </Link>
            <Link
              href="#samples"
              className="inline-flex min-h-11 items-center justify-center border border-desk-900 px-5 text-sm text-desk-900 transition hover:bg-desk-200"
            >
              查看演示样本
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-8 border-t border-desk-300 pt-4 text-sm text-desk-500">
            <span><strong className="mr-2 font-mono text-desk-900">03</strong>目标市场</span>
            <span><strong className="mr-2 font-mono text-desk-900">04</strong>平台调性</span>
            <span><strong className="mr-2 font-mono text-desk-900">10</strong>演示样本</span>
            <span><strong className="mr-2 text-desk-900">无需登录</strong>直接可用</span>
          </div>
        </div>
        <div className="lg:col-span-5">
          <ReviewDesk />
        </div>
      </section>

      <section className="border-y border-desk-900 py-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-xs tracking-[0.12em] text-redline">EDITORIAL PIPELINE</p>
            <h2 className="mt-1 text-2xl font-bold text-desk-900">一条文案，四道关</h2>
          </div>
          <p className="max-w-xl text-sm leading-7 text-desk-500">
            先按安全与文化底线标出雷点，再按市场与平台校准口径，最后留下可复制的定稿。
          </p>
        </div>
        <EditorialFlow />
      </section>

      <section className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-desk-900 pb-3">
            <h2 className="text-xl font-bold text-desk-900">今日雷区</h2>
            <span className="text-xs text-desk-500">来源：内置示例 · 非实时热点</span>
          </div>
          <ul>
            {hotRisks.map((item, index) => (
              <li key={item.id} className="grid gap-2 border-b border-desk-300 py-4 sm:grid-cols-[48px_1fr]">
                <span className="font-mono text-xs text-desk-500">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border border-desk-300 px-2 py-0.5 text-xs text-desk-700">
                      {item.market === "all" ? "三地通用" : MARKET_LABEL[item.market]}
                    </span>
                    <span className="text-xs font-semibold text-redline">{item.tag}</span>
                  </div>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 block text-sm font-medium text-desk-900 underline decoration-desk-300 underline-offset-4 hover:decoration-redline"
                  >
                    {item.title}
                  </a>
                  <p className="mt-1.5 text-sm leading-6 text-desk-500">{item.note}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <aside className="lg:col-span-5">
          <div className="border border-desk-900">
            <div className="border-b border-desk-900 px-4 py-3">
              <h2 className="text-base font-bold text-desk-900">审校原则</h2>
            </div>
            <dl>
              <div className="grid grid-cols-[64px_1fr] border-b border-desk-300">
                <dt className="border-r border-desk-300 px-3 py-4 text-xs font-semibold text-redline">安全</dt>
                <dd className="px-4 py-4 text-sm leading-6 text-desk-700">绝对化、医疗承诺、收益保证先于文风处理。</dd>
              </div>
              <div className="grid grid-cols-[64px_1fr] border-b border-desk-300">
                <dt className="border-r border-desk-300 px-3 py-4 text-xs font-semibold text-redline">文化</dt>
                <dd className="px-4 py-4 text-sm leading-6 text-desk-700">称谓、面子、宗教与颜色意象按市场复核。</dd>
              </div>
              <div className="grid grid-cols-[64px_1fr]">
                <dt className="border-r border-desk-300 px-3 py-4 text-xs font-semibold text-redline">平台</dt>
                <dd className="px-4 py-4 text-sm leading-6 text-desk-700">TikTok、X、社群与品牌对外使用不同语气。</dd>
              </div>
            </dl>
          </div>
        </aside>
      </section>

      <section id="samples" className="scroll-mt-20">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-desk-900 pb-3">
          <h2 className="text-xl font-bold text-desk-900">演示样本</h2>
          <span className="mono-num text-xs text-desk-500">3 个市场 · 4 种平台 · 共 {cards.length} 条</span>
        </div>
        <p className="mt-3 text-sm text-desk-500">
          {liveReady
            ? "点开任意一条即自动送检，将优先尝试实时审校（约 20–60 秒）；暂不可用时会自动降级并明确标注。"
            : "点开任意一条即自动送检，立刻出演示报告；自己粘贴文案则由内置规则逐条判定。"}
        </p>
        <ul className="mt-4 border-t border-desk-300">
          {cards.map((card, index) => (
            <li key={card.id}>
              <Link
                href={`/inspect?sample=${card.id}`}
                className="group grid gap-3 border-b border-desk-300 py-4 transition hover:bg-desk-200/60 sm:grid-cols-[48px_64px_1fr_120px] sm:items-center"
              >
                <span className="font-mono text-xs text-desk-500">{String(index + 1).padStart(2, "0")}</span>
                <span className={`text-xs font-semibold ${VERDICT_STYLE[card.verdict]}`}>
                  {VERDICT_LABEL[card.verdict]}
                </span>
                <span>
                  <span className="block text-sm font-semibold text-desk-900 group-hover:text-redline">{card.title}</span>
                  <span className="mt-1 block break-words text-xs text-desk-500">
                    {card.text.slice(0, 44)}
                    {card.text.length > 44 ? "…" : ""}
                  </span>
                </span>
                <span className="mono-num text-left text-xs text-desk-500 sm:text-right">{card.riskCount} 条雷点</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
