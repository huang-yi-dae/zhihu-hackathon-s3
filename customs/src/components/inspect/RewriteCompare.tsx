"use client";

import { useState } from "react";

export function RewriteCompare({
  original,
  rewrite,
  toneTips,
}: {
  original: string;
  rewrite: string;
  toneTips: string[];
}) {
  const [copied, setCopied] = useState(false);

  async function copyRewrite() {
    try {
      await navigator.clipboard.writeText(rewrite);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="paper-card px-5 py-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-ink-900">本地化定稿</h2>
        <button
          type="button"
          onClick={copyRewrite}
          className="border border-ink-900 px-3 py-1.5 text-xs text-ink-900 transition-colors hover:bg-ink-900 hover:text-paper-50"
        >
          {copied ? "已复制" : "复制定稿"}
        </button>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <p className="text-xs tracking-wide text-ink-500">送检原文</p>
          <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words border hairline bg-paper-100/50 p-3 text-sm leading-6 text-ink-700">
            {original}
          </pre>
        </div>
        <div>
          <p className="text-xs tracking-wide text-pass-600">通关定稿</p>
          <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words border border-pass-600/40 bg-pass-600/5 p-3 text-sm leading-6 text-ink-900">
            {rewrite}
          </pre>
        </div>
      </div>

      {toneTips.length > 0 && (
        <div className="mt-5 border-t hairline pt-4">
          <p className="text-xs tracking-wide text-ink-500">平台语气</p>
          <ul className="mt-2 space-y-1.5">
            {toneTips.map((tip, index) => (
              <li key={index} className="text-sm leading-6 text-ink-700">
                · {tip}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
