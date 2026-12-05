"use client";

import { useEffect, useRef, useState } from "react";
import type { Engine } from "@/lib/analysis/types";

type CopyState = "idle" | "copied" | "failed";
type CopyKind = "rewrite" | "translation";

/** 剪贴板 API 不可用（如非安全上下文）时退回 execCommand，尽量替用户把复制做成。 */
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

export function RewriteCompare({
  original,
  rewrite,
  translation,
  toneTips,
  engine,
  stale = false,
}: {
  original: string;
  rewrite: string;
  translation?: string;
  toneTips: string[];
  engine: Engine;
  /** 文案或口径已改动：这里的结果对应的是修改前的输入，按钮文案要说清楚。 */
  stale?: boolean;
}) {
  const [copyStates, setCopyStates] = useState<Record<CopyKind, CopyState>>({
    rewrite: "idle",
    translation: "idle",
  });
  const fallbackRef = useRef<HTMLTextAreaElement | null>(null);
  const copySeq = useRef<Record<CopyKind, number>>({ rewrite: 0, translation: 0 });
  const resetTimers = useRef<Partial<Record<CopyKind, ReturnType<typeof setTimeout>>>>({});
  const isRules = engine === "rules";
  const resultLabel = isRules ? "修改清单" : "本地化定稿";

  useEffect(() => () => {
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

  function buttonClass(state: CopyState): string {
    return `inline-flex min-h-11 items-center justify-center border px-3 text-xs transition ${
      state === "copied"
        ? "border-pass bg-pass/5 text-pass"
        : "border-desk-900 text-desk-900 hover:bg-desk-900 hover:text-white"
    }`;
  }

  return (
    <section className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-desk-900 pb-3">
        <h2 className="text-base font-bold text-desk-900">{resultLabel}</h2>
        <div className="flex flex-wrap items-center gap-3">
          {copyStates.rewrite === "failed" && (
            <span role="status" className="text-xs text-redline">
              复制失败，请选中{resultLabel}文本手动复制
            </span>
          )}
          {copyStates.translation === "failed" && (
            <span role="status" className="text-xs text-redline">
              复制失败，请选中日文定稿文本手动复制
            </span>
          )}
          <button
            type="button"
            onClick={() => void copyText("rewrite", rewrite)}
            aria-live="polite"
            className={buttonClass(copyStates.rewrite)}
          >
            {copyStates.rewrite === "copied"
              ? "已复制"
              : stale
                ? `复制修改前的${isRules ? "清单" : "定稿"}`
                : isRules
                  ? "复制修改清单"
                  : "复制定稿"}
          </button>
          {translation && (
            <button
              type="button"
              onClick={() => void copyText("translation", translation)}
              aria-live="polite"
              className={buttonClass(copyStates.translation)}
            >
              {copyStates.translation === "copied"
                ? "日文已复制"
                : stale
                  ? "复制修改前的日文定稿"
                  : "复制日文定稿"}
            </button>
          )}
        </div>
      </div>

      <textarea
        ref={fallbackRef}
        aria-hidden="true"
        tabIndex={-1}
        readOnly
        className="pointer-events-none absolute h-px w-px opacity-0"
      />

      <div className={`mt-4 grid gap-4 ${translation ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
        <div>
          <p className="text-xs text-desk-500">送检原文</p>
          <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words border border-desk-300 bg-desk-50 p-3 text-sm leading-6 text-desk-700">
            {original}
          </pre>
        </div>
        <div>
          <p className={`text-xs ${isRules ? "text-desk-500" : "text-pass"}`}>
            {isRules ? "修改清单" : "通关定稿"}
          </p>
          <pre className={`mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words border p-3 text-sm leading-6 text-desk-900 ${isRules ? "border-desk-300 bg-desk-50" : "border-pass/50 bg-pass/5"}`}>
            {rewrite}
          </pre>
        </div>
        {translation && (
          <div>
            <p className="text-xs text-pass">日文定稿</p>
            <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words border border-pass/50 bg-pass/5 p-3 text-sm leading-6 text-desk-900">
              {translation}
            </pre>
          </div>
        )}
      </div>

      {toneTips.length > 0 && (
        <div className="mt-5 border-t border-desk-300 pt-4">
          <p className="text-xs text-desk-500">平台语气</p>
          <ul className="mt-2 space-y-1.5">
            {toneTips.map((tip, index) => (
              <li key={index} className="flex gap-2 text-sm leading-6 text-desk-700">
                <span className="text-redline">·</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
