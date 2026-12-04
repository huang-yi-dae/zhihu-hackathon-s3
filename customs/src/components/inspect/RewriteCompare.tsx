"use client";

import { useEffect, useRef, useState } from "react";
import type { Engine } from "@/lib/analysis/types";

type CopyState = "idle" | "copied" | "failed";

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
  toneTips,
  engine,
  stale = false,
}: {
  original: string;
  rewrite: string;
  toneTips: string[];
  engine: Engine;
  /** 文案或口径已改动：这里的结果对应的是修改前的输入，按钮文案要说清楚。 */
  stale?: boolean;
}) {
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const fallbackRef = useRef<HTMLTextAreaElement | null>(null);
  const copySeq = useRef(0);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isRules = engine === "rules";
  const resultLabel = isRules ? "修改清单" : "本地化定稿";

  useEffect(() => () => {
    copySeq.current += 1;
    if (resetTimer.current) clearTimeout(resetTimer.current);
  }, []);

  async function copyRewrite() {
    const seq = ++copySeq.current;
    if (resetTimer.current) clearTimeout(resetTimer.current);
    const ok = await writeClipboard(rewrite, fallbackRef.current);
    if (seq !== copySeq.current) return;
    setCopyState(ok ? "copied" : "failed");
    resetTimer.current = setTimeout(() => {
      if (seq === copySeq.current) setCopyState("idle");
    }, ok ? 1600 : 3200);
  }

  return (
    <section className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-desk-900 pb-3">
        <h2 className="text-base font-bold text-desk-900">{resultLabel}</h2>
        <div className="flex flex-wrap items-center gap-3">
          {copyState === "failed" && (
            <span role="status" className="text-xs text-redline">
              复制失败，请选中{resultLabel}文本手动复制
            </span>
          )}
          <button
            type="button"
            onClick={copyRewrite}
            aria-live="polite"
            className={`inline-flex min-h-11 items-center justify-center border px-3 text-xs transition ${
              copyState === "copied"
                ? "border-pass bg-pass/5 text-pass"
                : "border-desk-900 text-desk-900 hover:bg-desk-900 hover:text-white"
            }`}
          >
            {copyState === "copied"
              ? "已复制"
              : stale
                ? `复制修改前的${isRules ? "清单" : "定稿"}`
                : isRules
                  ? "复制修改清单"
                  : "复制定稿"}
          </button>
        </div>
      </div>

      <textarea
        ref={fallbackRef}
        aria-hidden="true"
        tabIndex={-1}
        readOnly
        className="pointer-events-none absolute h-px w-px opacity-0"
      />

      <div className="mt-4 grid gap-4 md:grid-cols-2">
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
