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
    <section className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-desk-900 pb-3">
        <h2 className="text-base font-bold text-desk-900">本地化定稿</h2>
        <button
          type="button"
          onClick={copyRewrite}
          className="inline-flex min-h-9 items-center justify-center border border-desk-900 px-3 text-xs text-desk-900 transition hover:bg-desk-900 hover:text-white"
        >
          {copied ? "已复制" : "复制定稿"}
        </button>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <p className="text-xs text-desk-500">送检原文</p>
          <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words border border-desk-300 bg-desk-50 p-3 text-sm leading-6 text-desk-700">
            {original}
          </pre>
        </div>
        <div>
          <p className="text-xs text-pass">通关定稿</p>
          <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words border border-pass/50 bg-pass/5 p-3 text-sm leading-6 text-desk-900">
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
