"use client";

import { useEffect, useRef, useState } from "react";
import type { InspectReport, Market, Platform } from "@/lib/analysis/types";
import {
  copyShareSummary,
  exportMarkdownReport,
} from "@/lib/report-export";

type StatusTone = "idle" | "success" | "error";

function DownloadIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3" />
    </svg>
  );
}

function PrintIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M6 9V3h12v6" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <path d="M6 14h12v7H6z" />
    </svg>
  );
}

export function ReportExportMenu({
  report,
  original,
  market,
  platform,
}: {
  report: InspectReport;
  original: string;
  market: Market;
  platform: Platform;
}) {
  const detailsRef = useRef<HTMLDetailsElement | null>(null);
  const summaryRef = useRef<HTMLElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ tone: StatusTone; message: string }>({
    tone: "idle",
    message: "",
  });

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      const details = detailsRef.current;
      if (!details?.open || !(event.target instanceof Node) || details.contains(event.target)) return;
      details.open = false;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || !detailsRef.current?.open) return;
      detailsRef.current.open = false;
      summaryRef.current?.focus();
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function closeMenu() {
    if (detailsRef.current) detailsRef.current.open = false;
  }

  async function handleExport() {
    setBusy(true);
    setStatus({ tone: "idle", message: "" });
    const result = await exportMarkdownReport({ report, original, market, platform });
    setStatus(result === "downloaded"
      ? { tone: "success", message: "Markdown 报告已下载。" }
      : result === "copied"
        ? { tone: "success", message: "当前浏览器无法下载，已复制完整报告内容。" }
        : { tone: "error", message: "下载与复制均失败，请稍后重试。" });
    setBusy(false);
    closeMenu();
  }

  async function handleCopySummary() {
    setBusy(true);
    setStatus({ tone: "idle", message: "" });
    const copied = await copyShareSummary({ report, original, market, platform });
    setStatus(copied
      ? { tone: "success", message: "分享摘要已复制。" }
      : { tone: "error", message: "复制失败，请稍后重试。" });
    setBusy(false);
    closeMenu();
  }

  function handlePrint() {
    closeMenu();
    try {
      window.print();
      setStatus({ tone: "success", message: "已打开浏览器打印。" });
    } catch {
      setStatus({ tone: "error", message: "无法打开打印，请使用浏览器菜单打印。" });
    }
  }

  const itemClass = "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm text-desk-700 transition hover:bg-desk-100 hover:text-desk-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-redline disabled:cursor-wait disabled:opacity-50";

  return (
    <div className="relative print:hidden">
      <details ref={detailsRef} className="group relative">
        <summary
          ref={summaryRef}
          className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full border border-desk-300 bg-desk-100 px-4 text-sm font-semibold text-desk-900 shadow-sm transition hover:border-desk-900 hover:bg-desk-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-redline [&::-webkit-details-marker]:hidden"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
            <path d="M12 16V4" />
            <path d="m7 9 5-5 5 5" />
            <path d="M5 20h14" />
          </svg>
          导出 / 分享
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 transition group-open:rotate-180">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </summary>
        <div className="absolute right-0 top-full z-30 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-desk-300 bg-desk-100 p-2 shadow-lg">
          <button type="button" onClick={() => void handleExport()} disabled={busy} className={itemClass}>
            <DownloadIcon />
            导出 Markdown
          </button>
          <button type="button" onClick={() => void handleCopySummary()} disabled={busy} className={itemClass}>
            <CopyIcon />
            复制分享摘要
          </button>
          <button type="button" onClick={handlePrint} disabled={busy} className={itemClass}>
            <PrintIcon />
            浏览器打印
          </button>
        </div>
      </details>
      <p
        aria-live="polite"
        className={`mt-2 max-w-64 text-right text-xs leading-5 ${
          status.tone === "error"
            ? "text-redline"
            : status.tone === "success"
              ? "text-pass"
              : "text-desk-500"
        }`}
      >
        {status.message}
      </p>
    </div>
  );
}
