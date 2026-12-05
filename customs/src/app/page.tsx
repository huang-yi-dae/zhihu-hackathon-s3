import Link from "next/link";
import { ReviewDesk } from "@/components/home/ReviewDesk";
import { DEFAULT_SAMPLE_ID, sampleSummaries } from "@/lib/data/samples";
import { isLlmConfigured } from "@/lib/llm/client";
import { JAPAN_FIRST_NOTICE, VERDICT_LABEL, type Verdict } from "@/lib/analysis/types";

export const dynamic = "force-dynamic";

const VERDICT_STYLE: Record<Verdict, string> = {
  clear: "text-pass",
  recheck: "text-amber",
  hold: "text-redline",
};

export default async function HomePage() {
  const cards = sampleSummaries().filter((card) => card.defaultMarket === "jp").slice(0, 3);
  const liveReady = isLlmConfigured();

  return (
    <div className="space-y-12">
      <section className="grid items-center gap-8 py-6 lg:grid-cols-12 lg:gap-10 lg:py-10">
        <div className="lg:col-span-6">
          <p className="font-mono text-xs tracking-[0.12em] text-redline">COPY CUSTOMS / JAPAN FIRST</p>
          <h1 className="mt-4 text-4xl font-black leading-[1.08] tracking-tight text-desk-900 sm:text-5xl lg:text-6xl">
            好文案，<br />先过审校这一关。
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-desk-700">
            日本 TikTok 文案审校：<span className="font-semibold text-desk-900">中文改稿 + 日文定稿</span>，每条风险都带可信度和证据。
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Link
              href={`/inspect?sample=${DEFAULT_SAMPLE_ID}`}
              className="inline-flex min-h-12 items-center justify-center bg-desk-900 px-6 text-sm font-bold text-white transition hover:bg-redline"
            >
              试用日本样例
            </Link>
            <Link
              href="/inspect"
              className="inline-flex min-h-12 items-center justify-center text-sm font-semibold text-desk-900 underline decoration-desk-300 underline-offset-4 transition hover:decoration-redline"
            >
              粘贴自己的文案
            </Link>
          </div>
          <p className="mt-4 text-xs leading-5 text-desk-500">
            无需登录 · 无 Key 可演示 · {liveReady ? "实时审校约 20–60 秒" : "当前为演示 / 规则模式"}
          </p>
          <p className="mt-5 border-l-2 border-redline pl-3 text-xs leading-5 text-desk-500">
            {JAPAN_FIRST_NOTICE}
          </p>
        </div>
        <div className="lg:col-span-6">
          <ReviewDesk />
        </div>
      </section>

      <section className="grid border-y border-desk-900 py-5 sm:grid-cols-3">
        {[
          ["01", "标雷点", "原文引用，高危不放行"],
          ["02", "给证据", "风险对应可核对来源"],
          ["03", "出定稿", "中文审校稿 + 日文定稿"],
        ].map(([step, title, note]) => (
          <div key={step} className="flex items-baseline gap-3 px-1 py-2 sm:px-4">
            <span className="font-mono text-xs text-redline">{step}</span>
            <div>
              <p className="text-sm font-bold text-desk-900">{title}</p>
              <p className="mt-0.5 text-xs text-desk-500">{note}</p>
            </div>
          </div>
        ))}
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-desk-900 pb-4">
          <div>
            <p className="font-mono text-xs tracking-[0.12em] text-redline">START WITH JAPAN</p>
            <h2 className="mt-1 text-2xl font-bold text-desk-900">先看这 3 个日本案例</h2>
          </div>
          <p className="text-xs text-desk-500">同一卖点，不同风险与改法</p>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {cards.map((card) => (
            <Link
              key={card.id}
              href={`/inspect?sample=${card.id}`}
              className="group flex min-h-44 flex-col border border-desk-300 p-4 transition hover:border-desk-900 hover:bg-desk-50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-semibold ${VERDICT_STYLE[card.verdict]}`}>
                  {VERDICT_LABEL[card.verdict]}
                </span>
                <span className="mono-num text-xs text-desk-500">{card.riskCount} 条雷点</span>
              </div>
              <h3 className="mt-3 text-sm font-bold leading-6 text-desk-900 group-hover:text-redline">
                {card.title}
              </h3>
              <p className="mt-2 line-clamp-3 text-xs leading-5 text-desk-500">{card.text}</p>
              <span className="mt-auto pt-3 text-xs font-semibold text-desk-900">查看完整报告 →</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
