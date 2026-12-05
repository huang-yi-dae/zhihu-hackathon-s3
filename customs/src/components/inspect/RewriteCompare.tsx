"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import type { Engine, Market } from "@/lib/analysis/types";

type CopyState = "idle" | "copied" | "failed";
type CopyKind = "original" | "rewrite" | "translation";

const COPY_LABEL: Record<CopyKind, string> = {
  original: "原文",
  rewrite: "中文稿",
  translation: "日文定稿",
};

async function writeClipboard(text: string, fallback: HTMLTextAreaElement | null): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (!fallback) return false;
    try {
      fallback.value = text;
      fallback.select();
      return document.execCommand("copy");
    } catch {
      return false;
    }
  }
}

function HighlightedText({ text }: { text: string }) {
  const parts = text.split(/(\[待补充[^\]]*\]|\[待補充[^\]]*\])/g);
  return (
    <>
      {parts.map((part, index) => (
        /^\[(?:待补充|待補充)[^\]]*\]$/.test(part) ? (
          <mark key={index} className="rounded bg-amber/20 px-1 py-0.5 text-inherit">
            {part}
          </mark>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        )
      ))}
    </>
  );
}

export function RewriteCompare({
  market,
  original,
  rewrite,
  translation,
  toneTips,
  engine,
  stale = false,
}: {
  market: Market;
  original: string;
  rewrite: string;
  translation?: string;
  toneTips: string[];
  engine: Engine;
  /** 文案或口径已改动：这里的结果对应的是修改前的输入，按钮文案要说清楚。 */
  stale?: boolean;
}) {
  const [copyStates, setCopyStates] = useState<Record<CopyKind, CopyState>>({
    original: "idle",
    rewrite: "idle",
    translation: "idle",
  });
  const fallbackRef = useRef<HTMLTextAreaElement | null>(null);
  const copySeq = useRef<Record<CopyKind, number>>({ original: 0, rewrite: 0, translation: 0 });
  const resetTimers = useRef<Partial<Record<CopyKind, ReturnType<typeof setTimeout>>>>({});
  const isJapan = market === "jp";
  const isRules = engine === "rules";
  const rewriteLabel = isJapan ? "中文审校稿" : isRules ? "中文定稿 / 修改清单" : "中文定稿";
  const rewriteCopyLabel = isJapan ? "复制中文审校稿" : "复制定稿";

  useEffect(() => () => {
    copySeq.current.original += 1;
    copySeq.current.rewrite += 1;
    copySeq.current.translation += 1;
    for (const timer of Object.values(resetTimers.current)) {
      if (timer) clearTimeout(timer);
    }
  }, []);

  async function copyText(kind: CopyKind, text: string) {
    const seq = ++copySeq.current[kind];
    const timer = resetTimers.current[kind];
    if (timer) clearTimeout(timer);
    const ok = await writeClipboard(text, fallbackRef.current);
    if (seq !== copySeq.current[kind]) return;
    setCopyStates((current) => ({ ...current, [kind]: ok ? "copied" : "failed" }));
    resetTimers.current[kind] = setTimeout(() => {
      if (seq === copySeq.current[kind]) {
        setCopyStates((current) => ({ ...current, [kind]: "idle" }));
      }
    }, ok ? 1600 : 3200);
  }

  function copyButton(kind: CopyKind, text: string, idleLabel: string) {
    const state = copyStates[kind];
    const copiedLabel = kind === "translation" ? "日文已复制" : "已复制";
    const staleLabel = kind === "rewrite"
      ? isJapan
        ? "复制修改前的中文审校稿"
        : "复制修改前的定稿"
      : `复制修改前的${COPY_LABEL[kind]}`;
    const label = state === "copied"
      ? copiedLabel
      : stale
        ? staleLabel
        : idleLabel;
    return (
      <button
        type="button"
        onClick={() => void copyText(kind, text)}
        className={`inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border px-3 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-redline ${
          state === "copied"
            ? "border-pass/40 bg-pass/5 text-pass"
            : state === "failed"
              ? "border-redline/40 bg-redline/5 text-redline"
              : "border-desk-300 bg-desk-100 text-desk-700 hover:border-desk-900 hover:text-desk-900"
        }`}
      >
        {label}
      </button>
    );
  }

  return (
    <section aria-labelledby="rewrite-compare-title" className="rewrite-compare rounded-3xl border border-desk-300 bg-desk-100 p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-desk-200 pb-4">
        <div>
          <p className="font-mono text-[11px] tracking-[0.16em] text-pass">REWRITE COMPARE</p>
          <h2 id="rewrite-compare-title" className="mt-1 text-xl font-bold tracking-tight text-desk-900">
            {isJapan ? "日本市场定稿对照" : "原文与中文定稿"}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {stale && (
            <span className="rounded-full border border-amber/30 bg-amber/5 px-3 py-1 text-xs font-medium text-amber">
              对应修改前输入
            </span>
          )}
          {isRules && (
            <span className="rounded-full border border-desk-300 bg-desk-50 px-3 py-1 text-xs text-desk-500">
              规则模式
            </span>
          )}
        </div>
      </div>

      <div aria-live="polite" className="min-h-0 print:hidden">
        {(Object.keys(copyStates) as CopyKind[]).map((kind) => copyStates[kind] === "failed" ? (
          <p key={kind} role="status" className="mt-3 text-xs text-redline">
            复制{COPY_LABEL[kind]}失败，请选中文本手动复制。
          </p>
        ) : null)}
      </div>

      <textarea
        ref={fallbackRef}
        aria-hidden="true"
        tabIndex={-1}
        readOnly
        className="pointer-events-none absolute h-px w-px opacity-0 print:hidden"
      />

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {isJapan ? (
          <>
            <div className="draft-column flex min-w-0 flex-col rounded-2xl border border-desk-300 bg-desk-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-desk-900">{rewriteLabel}</h3>
                {copyButton("rewrite", rewrite, rewriteCopyLabel)}
              </div>
              <pre className="mt-3 max-h-96 flex-1 overflow-auto whitespace-pre-wrap break-words text-sm leading-7 text-desk-900">
                <HighlightedText text={rewrite} />
              </pre>
            </div>
            <div className="draft-column flex min-w-0 flex-col rounded-2xl border border-pass/30 bg-pass/5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-pass">日文定稿</h3>
                {translation && copyButton("translation", translation, "复制日文定稿")}
              </div>
              {translation ? (
                <pre className="mt-3 max-h-96 flex-1 overflow-auto whitespace-pre-wrap break-words text-sm leading-7 text-desk-900">
                  <HighlightedText text={translation} />
                </pre>
              ) : (
                <div className="mt-3 flex flex-1 items-center rounded-xl border border-dashed border-amber/40 bg-desk-100/70 p-4 text-sm leading-6 text-desk-700">
                  日文定稿暂未生成，请人工翻译或补充后再发布。
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="draft-column flex min-w-0 flex-col rounded-2xl border border-desk-300 bg-desk-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-desk-900">送检原文</h3>
                {copyButton("original", original, "复制原文")}
              </div>
              <pre className="mt-3 max-h-96 flex-1 overflow-auto whitespace-pre-wrap break-words text-sm leading-7 text-desk-700">
                <HighlightedText text={original} />
              </pre>
            </div>
            <div className="draft-column flex min-w-0 flex-col rounded-2xl border border-pass/30 bg-pass/5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-pass">{rewriteLabel}</h3>
                {copyButton("rewrite", rewrite, rewriteCopyLabel)}
              </div>
              <pre className="mt-3 max-h-96 flex-1 overflow-auto whitespace-pre-wrap break-words text-sm leading-7 text-desk-900">
                <HighlightedText text={rewrite} />
              </pre>
            </div>
          </>
        )}
      </div>

      {isRules && (
        <p className="mt-4 rounded-xl bg-desk-50 px-3 py-2 text-xs leading-5 text-desk-500">
          规则模式提供的是修改清单，请人工整合为最终发布稿。
        </p>
      )}

      {toneTips.length > 0 && (
        <div className="mt-5 border-t border-desk-200 pt-4 print:hidden">
          <h3 className="text-sm font-bold text-desk-900">平台语气</h3>
          <ul className="mt-2 space-y-1.5">
            {toneTips.map((tip, index) => (
              <li key={index} className="flex gap-2 text-sm leading-6 text-desk-700">
                <span className="text-redline" aria-hidden="true">·</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
