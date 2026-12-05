"use client";

import Link from "next/link";
import { QuickInspectForm } from "@/components/home/QuickInspectForm";
import { useGateBook } from "@/lib/auth/useGateBook";
import { copyTemplates } from "@/lib/templates";
import {
  ENGINE_LABEL,
  MARKET_LABEL,
  PLATFORM_LABEL,
  VERDICT_LABEL,
  type Engine,
  type Verdict,
} from "@/lib/analysis/types";

const VERDICT_BADGE: Record<Verdict, string> = {
  clear: "badge badge-brand",
  recheck: "badge badge-warning",
  hold: "badge badge-danger",
};

const STEPS = [
  {
    no: "01",
    label: "INPUT",
    title: "粘贴文案",
    note: "选好目标市场与平台，原文只留在当前标签页。",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M8 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M9 9h8M9 13h8M9 17h5M13 4h7v7M20 4l-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    no: "02",
    label: "CHECK",
    title: "标出雷点",
    note: "每条判断回指原文，标清风险等级与可核对依据。",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.6" />
        <path d="m15.5 15.5 4 4M8 10.5h5M10.5 8v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    no: "03",
    label: "CLEAR",
    title: "拿走定稿",
    note: "保留原意，输出符合平台调性的本地化发布版本。",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M7 3.5h7l4 4V20a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M14 3.5V8h4M9 13l2 2 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

function formatTime(at: number) {
  const date = new Date(at);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(date.getMonth() + 1)}.${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5 text-brand">
      <path d="m3.5 8 3 3 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function RecentGateBook() {
  const { ready, entries } = useGateBook();
  const recent = entries.slice(0, 3);

  return (
    <section aria-labelledby="recent-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-brand">LOCAL LOGBOOK</p>
          <h2 id="recent-heading" className="section-title mt-2">最近关册</h2>
        </div>
        <Link href="/mine" className="btn btn-ghost btn-sm">
          打开关册
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
            <path d="M4 10h11M11 6l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </div>

      {!ready ? (
        <div className="panel mt-5 p-6 text-sm text-muted-foreground" role="status">正在读取本机关册…</div>
      ) : recent.length === 0 ? (
        <div className="panel mt-5 flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-ink">关册还是空的</p>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">完成一次送检后，判定、口径与文案会保存在这台设备。</p>
          </div>
          <a href="#quick-inspect" className="btn btn-secondary btn-sm shrink-0">送检第一条</a>
        </div>
      ) : (
        <div className="mt-5 grid gap-3 lg:grid-cols-3">
          {recent.map((entry) => {
            const verdict = entry.verdict as Verdict;
            const engine = entry.engine as Engine;
            const body = (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={VERDICT_BADGE[verdict] ?? "badge badge-neutral"}>{VERDICT_LABEL[verdict] ?? entry.verdict}</span>
                  <span className="text-[11px] text-muted-foreground">{MARKET_LABEL[entry.market as keyof typeof MARKET_LABEL] ?? entry.market} / {PLATFORM_LABEL[entry.platform as keyof typeof PLATFORM_LABEL] ?? entry.platform}</span>
                  <span className="mono-num ml-auto text-[10px] text-muted-foreground">{formatTime(entry.at)}</span>
                </div>
                <h3 className="mt-3 line-clamp-1 text-sm font-bold text-ink group-hover:text-brand">{entry.title}</h3>
                <p className="mt-2 line-clamp-2 text-xs leading-6 text-muted-foreground">{entry.excerpt}</p>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-[11px] text-muted-foreground">
                  <span>{ENGINE_LABEL[engine] ?? entry.engine}</span>
                  <span className="mono-num">{entry.riskCount} 条雷点</span>
                </div>
              </>
            );
            return entry.text ? (
              <Link key={entry.id} href={`/inspect?entry=${encodeURIComponent(entry.id)}`} className="card card-interactive group block p-5">
                {body}
              </Link>
            ) : (
              <div key={entry.id} className="card p-5">{body}</div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function HomePage() {
  const previews = copyTemplates.slice(0, 6);

  return (
    <div className="space-y-16 sm:space-y-20">
      <section className="hero-grid grid items-center gap-10 py-5 lg:grid-cols-[1.04fr_0.96fr] lg:gap-14 lg:py-10">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand-dark">
            <span className="signal-dot" />
            文化海关 · 文案审校
          </div>
          <h1 className="mt-6 font-display text-[clamp(2.75rem,6vw,4.75rem)] font-extrabold leading-[1.08] tracking-[-0.055em] text-ink">
            好文案，<br />
            <span className="text-brand">体面过关。</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-8 text-desk-700 sm:text-lg">
            把推广文案与对外话术送进日、韩、东南亚文化海关。标出雷点、给出依据，再交一版可直接发布的本地化定稿。
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <a href="#quick-inspect" className="btn btn-primary px-6">
              开始送检
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                <path d="M4 10h11M11 6l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
            <Link href="/templates" className="btn btn-secondary px-6">浏览场景模板</Link>
          </div>

          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><CheckIcon />免登录可用</span>
            <span className="inline-flex items-center gap-1.5"><CheckIcon />原文不进入 URL</span>
            <span className="inline-flex items-center gap-1.5"><CheckIcon />本机关册可回看</span>
          </div>
        </div>

        <QuickInspectForm />
      </section>

      <section aria-label="服务范围" className="grid grid-cols-3 divide-x divide-border rounded-card border border-border bg-white py-4 shadow-card">
        {[
          ["03", "目标市场"],
          ["04", "平台调性"],
          ["2000", "单次字数上限"],
        ].map(([value, label]) => (
          <div key={label} className="px-3 text-center sm:px-6">
            <p className="mono-num text-xl font-semibold text-ink sm:text-2xl">{value}</p>
            <p className="mt-1 text-[11px] text-muted-foreground sm:text-xs">{label}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="flow-heading">
        <div className="max-w-2xl">
          <p className="eyebrow text-brand">HOW IT CLEARS</p>
          <h2 id="flow-heading" className="section-title mt-2">三步，把风险变成可发布的表达</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">不是一句“能否发布”，而是一条能核对、能修改、能直接执行的审校路径。</p>
        </div>
        <ol className="mt-6 grid gap-3 md:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step.no} className="card relative overflow-hidden p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-brand-soft text-brand-dark">{step.icon}</span>
                <span className="mono-num text-xs text-muted-foreground">{step.no} / {step.label}</span>
              </div>
              <h3 className="mt-5 text-lg font-bold text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">{step.note}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="templates-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="max-w-2xl">
            <p className="eyebrow text-brand">SCENARIO TEMPLATES</p>
            <h2 id="templates-heading" className="section-title mt-2">从场景出发，不从空白开始</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">先选一个常见出海场景，把模板带进审校台，再替换成你的产品与卖点。</p>
          </div>
          <Link href="/templates" className="btn btn-secondary btn-sm shrink-0">
            查看全部模板
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
              <path d="M4 10h11M11 6l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>

        {previews.length === 0 ? (
          <div className="panel mt-6 p-6 text-sm text-muted-foreground">模板库正在整理中，先直接粘贴文案送检。</div>
        ) : (
          <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {previews.map((template) => (
              <Link key={template.id} href="/templates" className="card card-interactive group flex flex-col p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge badge-brand">{MARKET_LABEL[template.market]}</span>
                  <span className="badge badge-neutral">{PLATFORM_LABEL[template.platform]}</span>
                  <span className="mono-num ml-auto text-[10px] text-muted-foreground">{template.placeholders.length} 待替换项</span>
                </div>
                <h3 className="mt-4 text-base font-bold text-ink group-hover:text-brand">{template.title}</h3>
                <p className="mt-1 text-xs font-medium text-brand">{template.goal}</p>
                <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted-foreground">{template.summary}</p>
                <div className="mt-auto flex flex-wrap gap-1.5 pt-5">
                  {template.riskTags.slice(0, 2).map((tag) => <span key={tag} className="badge badge-neutral">{tag}</span>)}
                  <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-ink">查看模板 <span aria-hidden="true">→</span></span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <RecentGateBook />
    </div>
  );
}
