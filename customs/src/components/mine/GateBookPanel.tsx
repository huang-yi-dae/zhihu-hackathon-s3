"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { clearGateBook, type GateBookEntry } from "@/lib/auth/anonymous";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useGateBook } from "@/lib/auth/useGateBook";
import {
  ENGINE_LABEL,
  MARKET_LABEL,
  PLATFORM_LABEL,
  VERDICT_LABEL,
  type Engine,
  type Market,
  type Platform,
  type Verdict,
} from "@/lib/analysis/types";

function formatTime(at: number): string {
  const date = new Date(at);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const VERDICT_STYLE: Record<Verdict, string> = {
  clear: "text-pass",
  recheck: "text-amber",
  hold: "text-redline",
};

function EntryBody({
  entry,
  reinspectable,
}: {
  entry: GateBookEntry;
  reinspectable: boolean;
}) {
  const verdict = entry.verdict as Verdict;
  const engine = entry.engine as Engine;
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`text-xs font-semibold ${VERDICT_STYLE[verdict] ?? "text-desk-700"}`}>
          {VERDICT_LABEL[verdict] ?? entry.verdict}
        </span>
        <span className="text-xs text-desk-500">
          {MARKET_LABEL[entry.market as Market] ?? entry.market} /{" "}
          {PLATFORM_LABEL[entry.platform as Platform] ?? entry.platform}
        </span>
        <span className="text-xs text-desk-500">{ENGINE_LABEL[engine] ?? entry.engine}</span>
        <span className={`mono-num ml-auto text-xs ${reinspectable ? "text-desk-500 group-hover:text-redline" : "text-desk-500"}`}>
          {reinspectable ? "再次送检 →" : formatTime(entry.at)}
        </span>
      </div>
      <p className="mt-2 break-words text-sm text-desk-900">{entry.title}</p>
      <p className="mt-1 break-words text-xs leading-6 text-desk-700">
        <span className="mono-num">{formatTime(entry.at)}</span>
        {" · "}
        {entry.excerpt}
        {entry.excerpt.length >= 40 ? "…" : ""}
        {" · "}
        {entry.riskCount} 条雷点
      </p>
    </>
  );
}

export function GateBookPanel() {
  const { ready, entries } = useGateBook();
  const { user, loading: authLoading } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const [clearError, setClearError] = useState("");
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const wasConfirming = useRef(false);

  // 二次确认 6 秒内没有动作就自动收回；键盘焦点在打开与关闭时都有明确落点。
  useEffect(() => {
    if (confirming) {
      wasConfirming.current = true;
      const frame = requestAnimationFrame(() => cancelRef.current?.focus());
      const timer = setTimeout(() => setConfirming(false), 6000);
      return () => {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
      };
    }
    if (wasConfirming.current) {
      wasConfirming.current = false;
      const frame = requestAnimationFrame(() => {
        (triggerRef.current ?? headingRef.current)?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [confirming]);

  const latest = entries[0];
  const latestScope = latest
    ? `${MARKET_LABEL[latest.market as Market] ?? latest.market} / ${PLATFORM_LABEL[latest.platform as Platform] ?? latest.platform}`
    : null;

  return (
    <div className="space-y-6">
      <section className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-desk-900 pb-4">
          <div>
            <p className="font-mono text-xs tracking-[0.1em] text-redline">REVIEWER / 身份卡</p>
            <h1 className="mt-1 text-2xl font-bold text-desk-900">我的关册</h1>
          </div>
          <span className="border border-desk-900 px-2 py-0.5 text-xs text-desk-700">
            {authLoading ? "身份读取…" : user ? "知乎已登录" : "免登录可用"}
          </span>
        </div>
        <p className="mt-4 text-sm leading-7 text-desk-700">
          送检记录只保存在这台设备的浏览器里：浏览器允许本地存储时刷新不变、换设备看不到、也不上传。
          知乎登录仅用于确认身份，不会上传或同步关册；清空浏览器数据会一并删除本机记录。
        </p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="border border-desk-300 p-4">
            <dt className="text-xs text-desk-500">审校员</dt>
            <dd className="mt-1 break-words text-sm text-desk-900">
              {authLoading ? "读取中…" : user ? `${user.name} · 知乎` : "匿名 · 本机"}
            </dd>
          </div>
          <div className="border border-desk-300 p-4">
            <dt className="text-xs text-desk-500">最近一次口径</dt>
            <dd className="mt-1 text-sm text-desk-900">
              {ready ? (latestScope ?? "还没有送检记录") : "读取中…"}
            </dd>
          </div>
        </dl>
      </section>

      <section className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-desk-900 pb-4">
          <div>
            <p className="font-mono text-xs tracking-[0.1em] text-redline">REVIEW LOG / 记录</p>
            <h2 ref={headingRef} tabIndex={-1} className="mt-1 text-base font-bold text-desk-900">送检记录</h2>
          </div>
          {entries.length > 0 &&
            (confirming ? (
              <div className="flex flex-wrap items-center gap-2 text-xs text-desk-700" role="group" aria-label="确认清空">
                <span>确认清空本机 {entries.length} 条记录？此操作不能撤销。</span>
                <button
                  type="button"
                  onClick={() => {
                    if (clearGateBook()) {
                      setClearError("");
                      setConfirming(false);
                    } else {
                      setClearError("清空失败，请检查浏览器存储权限后重试。");
                    }
                  }}
                  className="inline-flex min-h-9 items-center justify-center bg-redline px-3 text-xs font-semibold text-white transition hover:bg-desk-900"
                >
                  确认清空
                </button>
                <button
                  ref={cancelRef}
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="inline-flex min-h-9 items-center justify-center border border-desk-300 px-3 text-xs text-desk-700 transition hover:border-desk-900 hover:text-desk-900"
                >
                  取消
                </button>
              </div>
            ) : (
              <button
                ref={triggerRef}
                type="button"
                onClick={() => {
                  setClearError("");
                  setConfirming(true);
                }}
                className="inline-flex min-h-9 items-center justify-center px-2 text-xs text-desk-500 underline decoration-desk-300 underline-offset-4 transition hover:text-redline hover:decoration-redline"
              >
                清空本机记录
              </button>
            ))}
        </div>

        {clearError && (
          <p role="status" className="mt-4 text-sm text-redline">{clearError}</p>
        )}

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
            {entries.map((entry) =>
              entry.text ? (
                <li key={entry.id}>
                  <Link
                    href={`/inspect?entry=${encodeURIComponent(entry.id)}`}
                    className="group -mx-2 block px-2 py-4 transition hover:bg-desk-200/60"
                  >
                    <EntryBody entry={entry} reinspectable />
                  </Link>
                </li>
              ) : (
                <li key={entry.id} className="py-4">
                  <EntryBody entry={entry} reinspectable={false} />
                </li>
              ),
            )}
          </ul>
        )}
      </section>
    </div>
  );
}
