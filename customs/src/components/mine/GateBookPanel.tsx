"use client";

import Link from "next/link";
import { clearGateBook } from "@/lib/auth/anonymous";
import { useGateBook } from "@/lib/auth/useGateBook";
import { DEMO_PREFERENCES } from "@/lib/analysis/preferences";
import {
  MARKET_LABEL,
  PLATFORM_LABEL,
  VERDICT_LABEL,
  type Market,
  type Platform,
  type Verdict,
} from "@/lib/analysis/types";

function formatTime(at: number): string {
  const date = new Date(at);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function GateBookPanel() {
  const { ready, anonymousId, entries } = useGateBook();

  return (
    <div className="space-y-4">
      <section className="paper-card px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-lg font-semibold text-ink-900">我的关册</h1>
          <span className="border border-ink-500 px-2 py-0.5 text-[11px] text-ink-500">
            L0 免登录
          </span>
        </div>
        <p className="mt-3 text-sm leading-7 text-ink-700">
          当前身份是浏览器本地的匿名关员，刷新页面不会变；送检记录只存在这台设备上，
          不上传服务端。
        </p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="border hairline px-3.5 py-3">
            <dt className="text-xs text-ink-500">匿名关员 ID</dt>
            <dd className="mono-num mt-1 break-all text-sm text-ink-900">
              {ready ? anonymousId || "（本地存储不可用）" : "读取中…"}
            </dd>
          </div>
          <div className="border hairline px-3.5 py-3">
            <dt className="text-xs text-ink-500">演示偏好</dt>
            <dd className="mt-1 text-sm text-ink-900">
              {MARKET_LABEL[DEMO_PREFERENCES.defaultMarket as Market]} ·{" "}
              {PLATFORM_LABEL[DEMO_PREFERENCES.defaultPlatform as Platform]}
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-xs leading-6 text-ink-500">
          {DEMO_PREFERENCES.note}
        </p>
      </section>

      <section className="paper-card px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-ink-900">送检记录</h2>
          {entries.length > 0 && (
            <button
              type="button"
              onClick={() => clearGateBook()}
              className="border hairline px-3 py-1 text-xs text-ink-700 transition-colors hover:bg-paper-100"
            >
              清空本机记录
            </button>
          )}
        </div>

        {!ready ? (
          <p className="mt-4 text-sm text-ink-500">读取中…</p>
        ) : entries.length === 0 ? (
          <p className="mt-4 text-sm text-ink-700">
            还没有记录。
            <Link
              href="/inspect"
              className="ml-1 underline decoration-paper-200 underline-offset-4 hover:decoration-stamp-500"
            >
              去过关台送检一条
            </Link>
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {entries.map((entry) => (
              <li key={entry.id} className="border hairline px-3.5 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="border border-ink-500 px-1.5 py-0.5 text-[11px] text-ink-500">
                    {VERDICT_LABEL[entry.verdict as Verdict] ?? entry.verdict}
                  </span>
                  <span className="text-[11px] text-ink-500">
                    {MARKET_LABEL[entry.market as Market] ?? entry.market} ·{" "}
                    {PLATFORM_LABEL[entry.platform as Platform] ?? entry.platform}
                  </span>
                  <span className="text-[11px] text-ink-500">
                    engine={entry.engine}
                  </span>
                  <span className="mono-num ml-auto text-[11px] text-ink-500">
                    {formatTime(entry.at)}
                  </span>
                </div>
                <p className="mt-2 text-sm text-ink-900">{entry.title}</p>
                <p className="mt-1 text-xs leading-6 text-ink-700">
                  {entry.excerpt}
                  {entry.excerpt.length >= 40 ? "…" : ""} · {entry.riskCount} 条雷点
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
