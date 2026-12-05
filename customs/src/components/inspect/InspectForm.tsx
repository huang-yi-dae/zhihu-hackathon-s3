"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  clearQuickDraft,
  readQuickDraft,
  type QuickDraft,
} from "@/components/home/QuickInspectForm";
import { ReportView } from "./ReportView";
import {
  appendGateBook,
  readGateBook,
  savePreferences,
  usePreferences,
} from "@/lib/auth/anonymous";
import { useGateBook } from "@/lib/auth/useGateBook";
import { samples } from "@/lib/data/samples";
import {
  isMarket,
  isPlatform,
  JAPAN_FIRST_NOTICE,
  MARKETS,
  MARKET_LABEL,
  MAX_INSPECT_TEXT_LENGTH,
  PLATFORMS,
  PLATFORM_LABEL,
  type InspectReport,
  type Market,
  type Platform,
} from "@/lib/analysis/types";

export type QuickInspectIntent = "auto-submit" | "edit" | "none";

export function getQuickInspectIntent(
  quickMode: boolean,
  editMode: boolean,
  draft: QuickDraft | null,
): QuickInspectIntent {
  if (!quickMode || !draft) return "none";
  return editMode || draft.autoSubmit === false ? "edit" : "auto-submit";
}

export function shouldFocusQuickEditor(
  quickMode: boolean,
  editMode: boolean,
  draft: QuickDraft | null,
): boolean {
  return quickMode && (editMode || draft?.autoSubmit === false);
}

export interface InspectFormProps {
  initialText: string;
  initialMarket: Market;
  initialPlatform: Platform;
  /** 带 ?sample= 进入：进页面即自动送检。 */
  initialSampleId?: string;
  /** 从关册记录回看：本机 localStorage 里的记录 id，进页面即自动送检。 */
  initialEntryId?: string;
  /** ?sample= 指向的样本不存在，已回落到默认样本。 */
  sampleMissing?: boolean;
  /** 服务端是否配置了实时审校；只用来给用户正确的等待预期。 */
  liveReady: boolean;
}

interface RunPayload {
  text: string;
  market: Market;
  platform: Platform;
  sampleId?: string;
  title?: string;
}

/** 接口错误码 → 用户能据此行动的一句话。 */
function describeError(code: string | undefined, status: number, retryAfter: number | null): string {
  switch (code) {
    case "rate_limited":
      return retryAfter ? `查验太频繁了，请 ${retryAfter} 秒后再试。` : "查验太频繁了，请稍等片刻再试。";
    case "text_too_long":
      return `文案超过 ${MAX_INSPECT_TEXT_LENGTH} 字，请精简后再送检。`;
    case "empty_text":
      return "请先粘贴要送检的文案。";
    case "invalid_market":
    case "invalid_platform":
      return "市场或平台选项无效，请重新选择。";
    case "invalid_json":
      return "请求格式有误，请刷新页面后重试。";
    default:
      return status >= 500 ? "查验服务暂时不可用，请稍后重试。" : "送检失败，请重试。";
  }
}

/* ---------- 选项按钮组 ---------- */

const PILL = "min-h-11 border px-3 text-sm transition";
const PILL_ON = "border-desk-900 bg-desk-900 text-white";
const PILL_OFF = "border-desk-300 text-desk-700 hover:border-desk-900 hover:text-desk-900";

function OptionGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  labelOf,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  labelOf: (value: T) => string;
}) {
  return (
    <div>
      <p className="text-sm text-desk-700">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={label}>
        {options.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={value === item}
            onClick={() => onChange(item)}
            className={`${PILL} ${value === item ? PILL_ON : PILL_OFF}`}
          >
            {labelOf(item)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function InspectForm({
  initialText,
  initialMarket,
  initialPlatform,
  initialSampleId,
  initialEntryId,
  sampleMissing,
  liveReady,
}: InspectFormProps) {
  const searchParams = useSearchParams();
  const quickMode = searchParams.get("quick") === "1";
  const editMode = searchParams.get("edit") === "1";
  const { ready: gateBookReady, entries: gateEntries } = useGateBook();
  const preferences = usePreferences();
  // 关册回看：记录来自 localStorage，服务端渲染时还没有，所以用「派生 + 覆盖」而不是在 effect 里 setState
  const entry = initialEntryId
    ? gateEntries.find((item) => item.id === initialEntryId)
    : undefined;
  const entryValid = Boolean(
    entry?.text && isMarket(entry.market) && isPlatform(entry.platform),
  );
  const entryMissing = Boolean(initialEntryId) && gateBookReady && !entryValid;

  // 用户显式改过的值优先；没改过就回落到 记录 → 样本 → 上次口径 → 服务端默认
  const [draft, setDraft] = useState<string | null>(null);
  const [marketChoice, setMarketChoice] = useState<Market | null>(null);
  const [platformChoice, setPlatformChoice] = useState<Platform | null>(null);
  const [sampleDropped, setSampleDropped] = useState(false);
  const [quickDraft, setQuickDraft] = useState<QuickDraft | null>(null);
  const [quickReady, setQuickReady] = useState(!quickMode);
  const [quickError, setQuickError] = useState("");
  const quickLoadedRef = useRef(false);

  const followsInitial = Boolean(initialSampleId) || Boolean(initialEntryId);
  const text =
    draft ??
    (entryValid && entry?.text ? entry.text : initialText);
  const market =
    marketChoice ??
    (entryValid && entry ? (entry.market as Market) : null) ??
    (followsInitial ? initialMarket : (preferences?.market ?? initialMarket));
  const platform =
    platformChoice ??
    (entryValid && entry ? (entry.platform as Platform) : null) ??
    (followsInitial ? initialPlatform : (preferences?.platform ?? initialPlatform));
  const sampleId = sampleDropped ? undefined : initialSampleId;

  const [report, setReport] = useState<InspectReport | null>(null);
  const [submitted, setSubmitted] = useState("");
  // 报告对应的口径：与表单当前选择分开保存，报告才能说明自己是按什么查的
  const [submittedMarket, setSubmittedMarket] = useState<Market>(initialMarket);
  const [submittedPlatform, setSubmittedPlatform] = useState<Platform>(initialPlatform);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  // 每次送检成功递增，用于在报告渲染完成后把视口带到通关章
  const [reportSeq, setReportSeq] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [undo, setUndo] = useState<{
    text: string;
    sampleDropped: boolean;
    report: InspectReport | null;
    submitted: string;
    submittedMarket: Market;
    submittedPlatform: Platform;
  } | null>(null);
  const stampRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const autoRanRef = useRef(false);
  // 请求序号：清空 / 新一次送检后，旧请求的响应直接丢弃，避免报告「复活」
  const requestSeq = useRef(0);
  // 异步回调里读到的是最新文案 / 口径 / 最新滚动意图
  const textRef = useRef(text);
  const scopeRef = useRef({ market, platform });
  const scrollGuard = useRef({ y: 0, moved: false });

  useEffect(() => {
    textRef.current = text;
  }, [text]);

  useEffect(() => {
    scopeRef.current = { market, platform };
  }, [market, platform]);

  // 快速送检只通过 sessionStorage 交接文案；读取后立即清除，避免重复自动送检。
  useEffect(() => {
    if (!quickMode) {
      quickLoadedRef.current = false;
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      if (!active || quickLoadedRef.current) return;
      quickLoadedRef.current = true;
      const savedDraft = readQuickDraft();
      clearQuickDraft();
      if (savedDraft) {
        setQuickDraft(savedDraft);
        setDraft(savedDraft.text);
        setMarketChoice(savedDraft.market);
        setPlatformChoice(savedDraft.platform);
        setSampleDropped(true);
        setQuickError("");
      } else {
        setQuickDraft(null);
        setDraft("");
        setSampleDropped(true);
        setQuickError("快速送检草稿未找到，请重新粘贴文案后开始审校。");
      }
      setQuickReady(true);
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [quickMode]);

  useEffect(() => {
    if (!quickMode || !quickReady) return;
    if (shouldFocusQuickEditor(quickMode, editMode, quickDraft)) {
      textareaRef.current?.focus();
    }
  }, [editMode, quickDraft, quickMode, quickReady]);

  // 用户在等待期间自己滚动过，就不再替他滚到通关章
  useEffect(() => {
    const onScroll = () => {
      if (Math.abs(window.scrollY - scrollGuard.current.y) > 24) scrollGuard.current.moved = true;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!loading) return;
    const startedAt = Date.now();
    const timer = setInterval(() => setElapsed(Math.round((Date.now() - startedAt) / 1000)), 500);
    return () => clearInterval(timer);
  }, [loading]);

  useEffect(() => {
    if (reportSeq === 0) return;
    // 用户正在输入就不抢视口；系统偏好减少动效时直接跳转
    const active = document.activeElement;
    if (active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    stampRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }, [reportSeq]);

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 8000);
    return () => clearTimeout(timer);
  }, [undo]);

  const runInspect = useCallback(async (payload: RunPayload) => {
    const trimmed = payload.text.trim();
    if (!trimmed) {
      setError("请先粘贴要送检的文案，或从首页选一条演示样本。");
      textareaRef.current?.focus();
      return;
    }
    const seq = requestSeq.current + 1;
    requestSeq.current = seq;
    setLoading(true);
    setError("");
    setElapsed(0);
    scrollGuard.current = { y: window.scrollY, moved: false };
    try {
      const response = await fetch("/api/inspect", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text: trimmed,
          market: payload.market,
          platform: payload.platform,
          sampleId: payload.sampleId,
        }),
      });
      if (seq !== requestSeq.current) return;
      const data = (await response.json()) as InspectReport & { error?: string };
      // 响应头到达后、响应体读完前仍可能清空或发起新请求；副作用前必须再验一次序号。
      if (seq !== requestSeq.current) return;
      if (!response.ok || data.error) {
        const retryAfter = Number(response.headers.get("retry-after"));
        setError(
          describeError(
            data.error,
            response.status,
            Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : null,
          ),
        );
        return;
      }
      setReport(data);
      setSubmitted(trimmed);
      setSubmittedMarket(payload.market);
      setSubmittedPlatform(payload.platform);
      const preferencesSaved = savePreferences({ market: payload.market, platform: payload.platform });
      const storageWarnings: string[] = [];
      if (!preferencesSaved) storageWarnings.push("本次口径未能保存在本机");
      // 同一文案、同一口径一分钟内重复送检（如刷新）不重复记账
      const previous = readGateBook()[0];
      const duplicate =
        previous?.text === trimmed &&
        previous.market === payload.market &&
        previous.platform === payload.platform &&
        Date.now() - previous.at < 60_000;
      if (!duplicate) {
        const saved = appendGateBook({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          at: Date.now(),
          title:
            payload.title ??
            samples.find((item) => item.id === payload.sampleId)?.title ??
            `${MARKET_LABEL[payload.market]} · ${PLATFORM_LABEL[payload.platform]}`,
          text: trimmed,
          market: payload.market,
          platform: payload.platform,
          verdict: data.verdict,
          engine: data.engine,
          riskCount: data.risks.length,
          excerpt: trimmed.slice(0, 40),
        });
        if (!saved) storageWarnings.push("本次记录未能保存在本机");
      }
      if (storageWarnings.length) setError(`查验已完成，但${storageWarnings.join("，")}。`);
      // 文案与口径都没被改动、用户也没自己滚走时，才把视口带到通关章
      if (
        !scrollGuard.current.moved &&
        textRef.current.trim() === trimmed &&
        scopeRef.current.market === payload.market &&
        scopeRef.current.platform === payload.platform
      ) {
        setReportSeq((count) => count + 1);
      }
    } catch {
      if (seq !== requestSeq.current) return;
      setError("网络异常，请检查连接后重试。");
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, []);

  // 进页面即按意图行动：允许自动送检的快速草稿 / 关册记录 / 演示样本直接送检。
  // 模板草稿与 edit=1 只进入编辑态；推迟到挂载后触发，避免严格模式重复请求。
  useEffect(() => {
    if (autoRanRef.current || (quickMode && !quickReady)) return;
    if (quickMode && getQuickInspectIntent(quickMode, editMode, quickDraft) !== "auto-submit") return;
    const payload: RunPayload | null = quickMode
      ? quickDraft
        ? {
            text: quickDraft.text,
            market: quickDraft.market,
            platform: quickDraft.platform,
          }
        : null
      : initialEntryId
        ? gateBookReady && entryValid && entry
          ? {
              text: entry.text as string,
              market: entry.market as Market,
              platform: entry.platform as Platform,
              title: entry.title,
            }
          : null
        : initialSampleId
          ? { text: initialText, market: initialMarket, platform: initialPlatform, sampleId: initialSampleId }
          : null;
    if (!payload) return;
    const timer = setTimeout(() => {
      autoRanRef.current = true;
      void runInspect(payload);
    }, 0);
    return () => clearTimeout(timer);
  }, [
    entry,
    entryValid,
    editMode,
    gateBookReady,
    initialEntryId,
    initialSampleId,
    initialText,
    initialMarket,
    initialPlatform,
    quickDraft,
    quickMode,
    quickReady,
    runInspect,
  ]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    void runInspect({ text, market, platform, sampleId });
  }

  function handleRerun(nextMarket: Market, nextPlatform: Platform) {
    setMarketChoice(nextMarket);
    setPlatformChoice(nextPlatform);
    void runInspect({ text, market: nextMarket, platform: nextPlatform, sampleId });
  }

  function handleTextChange(value: string) {
    setDraft(value);
    setUndo(null);
    if (error) setError("");
    if (quickError) setQuickError("");
    // 手改文案后不再按样本走预烘焙，避免结果与输入不符。
    // 这里只清本地 sampleId，不改 URL：改 URL 会让服务端重新按 query（或默认样本）
    // 渲染并重挂载表单，刚输入的内容会被覆盖。
    if (sampleId) setSampleDropped(true);
  }

  function handleClear() {
    if (!text && !report) return;
    requestSeq.current += 1; // 在飞的请求作废，回来也不复活报告
    setLoading(false);
    setUndo({
      text,
      sampleDropped,
      report,
      submitted,
      submittedMarket,
      submittedPlatform,
    });
    setDraft("");
    textRef.current = "";
    setReport(null);
    setSampleDropped(true);
    setError("");
    textareaRef.current?.focus();
  }

  function handleUndo() {
    if (!undo) return;
    setDraft(undo.text);
    textRef.current = undo.text;
    setSampleDropped(undo.sampleDropped);
    setReport(undo.report);
    setSubmitted(undo.submitted);
    setSubmittedMarket(undo.submittedMarket);
    setSubmittedPlatform(undo.submittedPlatform);
    setUndo(null);
    textareaRef.current?.focus();
  }

  const stale =
    report !== null &&
    (text.trim() !== submitted || market !== submittedMarket || platform !== submittedPlatform);

  return (
    <div className="space-y-6">
      {(sampleMissing || entryMissing || quickError) && (
        <p role="status" className="rounded-control border border-amber bg-amber/5 px-4 py-3 text-sm text-desk-700">
          {quickError
            ? quickError
            : sampleMissing
              ? "示例链接已失效，已为你载入默认示例。"
              : "这条记录已不在本机关册里，请重新粘贴文案送检。"}
        </p>
      )}

      <form onSubmit={handleSubmit} className="inspect-form panel p-5 sm:p-6 print:hidden">
        <div className="border-b border-desk-900 pb-4">
          <p className="font-mono text-xs tracking-[0.1em] text-redline">INPUT / 送检文案</p>
          <h1 className="mt-1 text-2xl font-bold text-desk-900">过关台</h1>
          <p className="mt-3 border-l-2 border-redline pl-3 text-xs leading-5 text-desk-500">
            {JAPAN_FIRST_NOTICE}
          </p>
        </div>

        <label htmlFor="copy-text" className="mt-5 block text-sm text-desk-700">
          送检文案
        </label>
        <textarea
          ref={textareaRef}
          id="copy-text"
          value={text}
          maxLength={MAX_INSPECT_TEXT_LENGTH}
          onChange={(event) => handleTextChange(event.target.value)}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
              event.preventDefault();
              void runInspect({ text, market, platform, sampleId });
            }
          }}
          rows={7}
          placeholder="粘贴要投放的推广文案或对外话术，例如：这瓶精华100%治愈痘痘肌，七天见效…"
          className="mt-2 w-full resize-y border border-desk-300 bg-desk-50 px-3 py-3 text-base leading-7 text-desk-900 outline-none transition focus:border-redline"
        />
        <div className="mt-1 flex items-center justify-between gap-3 text-xs text-desk-500">
          <span aria-live="polite">
            {undo ? (
              <>
                已清空
                <button
                  type="button"
                  onClick={handleUndo}
                  className="ml-2 min-h-11 font-semibold text-redline underline decoration-redline/40 underline-offset-4 hover:decoration-redline"
                >
                  撤销
                </button>
              </>
            ) : sampleId ? (
              "演示样本 · 改动文案后会按你的版本重新审校"
            ) : (
              "Ctrl / ⌘ + Enter 直接送检"
            )}
          </span>
          <span className="mono-num">{text.length}/{MAX_INSPECT_TEXT_LENGTH}</span>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <OptionGroup
            label="目标市场"
            options={MARKETS}
            value={market}
            onChange={setMarketChoice}
            labelOf={(item) => MARKET_LABEL[item]}
          />
          <OptionGroup
            label="平台调性"
            options={PLATFORMS}
            value={platform}
            onChange={setPlatformChoice}
            labelOf={(item) => PLATFORM_LABEL[item]}
          />
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-11 items-center justify-center bg-desk-900 px-5 text-sm font-bold text-white transition hover:bg-redline disabled:opacity-50"
          >
            {loading ? `查验中… ${elapsed}s` : "开始查验"}
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={!text && !report}
            className="inline-flex min-h-11 items-center justify-center px-2 text-sm text-desk-500 underline decoration-desk-300 underline-offset-4 transition hover:text-redline hover:decoration-redline disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-desk-500 disabled:hover:decoration-desk-300"
          >
            清空
          </button>
          {loading && (
            <span aria-live="polite" className="text-xs text-desk-500">
              {liveReady ? "实时审校通常需要 20–60 秒，可以先做别的" : "通常几秒内完成"}
            </span>
          )}
          {error && (
            <span role="alert" className="text-sm text-redline">
              {error}
            </span>
          )}
        </div>
      </form>

      {report && (
        <div id="customs-stamp" ref={stampRef} className="scroll-mt-20">
          <ReportView
            report={report}
            original={submitted}
            market={submittedMarket}
            platform={submittedPlatform}
            stale={stale}
            loading={loading}
            onRerun={handleRerun}
            onRerunCurrent={() => void runInspect({ text, market, platform, sampleId })}
          />
        </div>
      )}
    </div>
  );
}
