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

const VERDICT_STYLE: Record<Verdict, string> = {
  clear: "text-pass",
  recheck: "text-amber",
  hold: "text-redline",
};

export function GateBookPanel() {
  const { ready, anonymousId, entries } = useGateBook();

  return (
    <div className="space-y-6">
      <section className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-desk-900 pb-4">
          <div>
            <p className="font-mono text-xs tracking-[0.1em] text-redline">REVIEWER / 身份卡</p>
            <h1 className="mt-1 text-2xl font-bold text-desk-900">我的关册</h1>
          </div>
          <span className="border border-desk-900 px-2 py-0.5 text-xs text-desk-700">L0 免登录</span>
        </div>
        <p className="mt-4 text-sm leading-7 text-desk-700">
          当前身份是浏览器本地的匿名审校员，刷新页面不会变；送检记录只存在这台设备上，
          不上传服务端。
        </p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="border border-desk-300 p-4">
            <dt className="text-xs text-desk-500">匿名审校员 ID</dt>
            <dd className="mono-num mt-1 break-all text-sm text-desk-900">
              {ready ? anonymousId || "（本地存储不可用）" : "读取中…"}
            </dd>
          </div>
          <div className="border border-desk-300 p-4">
            <dt className="text-xs text-desk-500">演示偏好</dt>
            <dd className="mt-1 text-sm text-desk-900">
              {MARKET_LABEL[DEMO_PREFERENCES.defaultMarket as Market]} /{" "}
              {PLATFORM_LABEL[DEMO_PREFERENCES.defaultPlatform as Platform]}
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-xs leading-6 text-desk-500">{DEMO_PREFERENCES.note}</p>
      </section>

      <section className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-desk-900 pb-4">
          <div>
            <p className="font-mono text-xs tracking-[0.1em] text-redline">REVIEW LOG / 记录</p>
            <h2 className="mt-1 text-base font-bold text-desk-900">送检记录</h2>
          </div>
          {entries.length > 0 && (
            <button
              type="button"
              onClick={() => clearGateBook()}
              className="inline-flex min-h-9 items-center justify-center border border-desk-900 px-3 text-xs text-desk-900 transition hover:bg-redline hover:text-white"
            >
              清空本机记录
            </button>
          )}
        </div>

        {!ready ? (
          <p className="mt-4 text-sm text-desk-500">读取中…</p>
        ) : entries.length === 0 ? (
          <p className="mt-4 text-sm text-desk-700">
            还没有记录。
            <Link
              href="/inspect"
              className="ml-1 underline decoration-desk-300 underline-offset-4 hover:decoration-redline"
            >
              去过关台送检一条
            </Link>
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-desk-300">
            {entries.map((entry) => {
              const verdict = entry.verdict as Verdict;
              return (
                <li key={entry.id} className="py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-xs font-semibold ${VERDICT_STYLE[verdict]}`}>
                      {VERDICT_LABEL[verdict] ?? entry.verdict}
                    </span>
                    <span className="text-xs text-desk-500">
                      {MARKET_LABEL[entry.market as Market] ?? entry.market} /{" "}
                      {PLATFORM_LABEL[entry.platform as Platform] ?? entry.platform}
                    </span>
                    <span className="font-mono text-xs text-desk-500">engine={entry.engine}</span>
                    <span className="mono-num ml-auto text-xs text-desk-500">{formatTime(entry.at)}</span>
                  </div>
                  <p className="mt-2 text-sm text-desk-900">{entry.title}</p>
                  <p className="mt-1 text-xs leading-6 text-desk-700">
                    {entry.excerpt}
                    {entry.excerpt.length >= 40 ? "…" : ""} / {entry.riskCount} 条雷点
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
