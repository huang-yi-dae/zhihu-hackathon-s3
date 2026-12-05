"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  isMarket,
  isPlatform,
  MARKETS,
  MARKET_LABEL,
  MAX_INSPECT_TEXT_LENGTH,
  PLATFORMS,
  PLATFORM_LABEL,
  type Market,
  type Platform,
} from "@/lib/analysis/types";

export const QUICK_DRAFT_KEY = "customs_quick_draft";

export interface QuickDraft {
  text: string;
  market: Market;
  platform: Platform;
  autoSubmit: boolean;
}

export type QuickDraftSaveState = "idle" | "saved" | "failed";

export function getQuickDraftSaveMessage(
  hasText: boolean,
  state: QuickDraftSaveState,
): string {
  if (state === "failed") return "草稿未能保存，请检查浏览器存储权限。";
  if (hasText && state === "saved") return "草稿已自动保存在当前标签页";
  return "草稿仅保存在当前标签页";
}

export function validateQuickDraft(draft: Pick<QuickDraft, "text">): string | null {
  if (!draft.text.trim()) return "请先粘贴要送检的文案。";
  if (draft.text.length > MAX_INSPECT_TEXT_LENGTH) {
    return `文案超过 ${MAX_INSPECT_TEXT_LENGTH} 字，请精简后再送检。`;
  }
  return null;
}

export function parseQuickDraft(raw: string | null): QuickDraft | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== "object" || parsed === null) return null;
    const candidate = parsed as Record<string, unknown>;
    if (
      typeof candidate.text !== "string" ||
      !isMarket(candidate.market) ||
      !isPlatform(candidate.platform)
    ) {
      return null;
    }
    return {
      text: candidate.text,
      market: candidate.market,
      platform: candidate.platform,
      autoSubmit: candidate.autoSubmit !== false,
    };
  } catch {
    return null;
  }
}

export function saveQuickDraft(draft: QuickDraft): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.sessionStorage.setItem(QUICK_DRAFT_KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function readQuickDraft(): QuickDraft | null {
  if (typeof window === "undefined") return null;
  try {
    return parseQuickDraft(window.sessionStorage.getItem(QUICK_DRAFT_KEY));
  } catch {
    return null;
  }
}

export function clearQuickDraft(): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.sessionStorage.removeItem(QUICK_DRAFT_KEY);
    return true;
  } catch {
    return false;
  }
}

function ArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
      <path d="M4 10h11M11 6l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
      <path d="M10 2.5 16 5v4.4c0 3.4-2.5 6.3-6 8.1-3.5-1.8-6-4.7-6-8.1V5l6-2.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="m7.3 9.8 1.8 1.8 3.6-3.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
      <rect x="4.5" y="8.5" width="11" height="8" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7 8.5V6a3 3 0 0 1 6 0v2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M10 11.5v2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function QuickInspectForm() {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [text, setText] = useState("");
  const [market, setMarket] = useState<Market>("jp");
  const [platform, setPlatform] = useState<Platform>("tiktok");
  const [draftSaveState, setDraftSaveState] = useState<QuickDraftSaveState>("idle");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (!active) return;
      const draft = readQuickDraft();
      if (draft) {
        setText(draft.text);
        setMarket(draft.market);
        setPlatform(draft.platform);
      }
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  function persistDraft(draft: QuickDraft): boolean {
    const saved = saveQuickDraft(draft);
    setDraftSaveState(saved ? "saved" : "failed");
    return saved;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const draft = { text, market, platform, autoSubmit: true };
    const validationError = validateQuickDraft(draft);
    if (validationError) {
      setError(validationError);
      textareaRef.current?.focus();
      return;
    }
    if (!persistDraft(draft)) {
      setError("草稿未能保存，请检查浏览器存储权限后重试。");
      return;
    }
    setError("");
    startTransition(() => router.push("/inspect?quick=1"));
  }

  const overLimit = text.length > MAX_INSPECT_TEXT_LENGTH;

  return (
    <div id="quick-inspect" className="relative scroll-mt-28">
      <div aria-hidden="true" className="absolute -right-3 -top-3 hidden h-24 w-24 rounded-[28px] border border-brand/15 bg-brand/5 sm:block" />
      <form onSubmit={handleSubmit} className="panel relative overflow-hidden p-5 sm:p-6" noValidate>
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="eyebrow text-brand">QUICK INSPECT</p>
            <h2 className="mt-1.5 font-display text-xl font-bold tracking-tight text-ink">实时送检</h2>
          </div>
          <span className="badge badge-neutral shrink-0">
            <span className="signal-dot text-brand" />
            免登录
          </span>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="quick-copy-text" className="label">送检文案</label>
            <span className={`mono-num text-[11px] ${overLimit ? "font-semibold text-danger" : "text-muted-foreground"}`}>
              {text.length}/{MAX_INSPECT_TEXT_LENGTH}
            </span>
          </div>
          <textarea
            ref={textareaRef}
            id="quick-copy-text"
            value={text}
            onChange={(event) => {
              const nextText = event.target.value;
              setText(nextText);
              persistDraft({ text: nextText, market, platform, autoSubmit: true });
              if (error) setError("");
            }}
            rows={6}
            placeholder="粘贴要投放的推广文案或对外话术，例如：这瓶精华七天改善痘痘肌，敏感肌也能放心用…"
            aria-invalid={Boolean(error) || overLimit}
            aria-describedby={error ? "quick-inspect-error" : "quick-inspect-hint"}
            className="textarea mt-2 min-h-40"
          />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="quick-market" className="label">目标市场</label>
            <div className="relative mt-2">
              <select
                id="quick-market"
                value={market}
                onChange={(event) => {
                  const nextMarket = event.target.value as Market;
                  setMarket(nextMarket);
                  persistDraft({ text, market: nextMarket, platform, autoSubmit: true });
                }}
                className="select appearance-none pr-10"
              >
                {MARKETS.map((item) => <option key={item} value={item}>{MARKET_LABEL[item]}</option>)}
              </select>
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground">
                <path d="m6 8 4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
          <div>
            <label htmlFor="quick-platform" className="label">平台调性</label>
            <div className="relative mt-2">
              <select
                id="quick-platform"
                value={platform}
                onChange={(event) => {
                  const nextPlatform = event.target.value as Platform;
                  setPlatform(nextPlatform);
                  persistDraft({ text, market, platform: nextPlatform, autoSubmit: true });
                }}
                className="select appearance-none pr-10"
              >
                {PLATFORMS.map((item) => <option key={item} value={item}>{PLATFORM_LABEL[item]}</option>)}
              </select>
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground">
                <path d="m6 8 4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>

        {error && (
          <p id="quick-inspect-error" role="alert" className="mt-3 rounded-control border border-danger/20 bg-danger/5 px-3 py-2 text-sm leading-6 text-danger">
            {error}
          </p>
        )}

        <button type="submit" disabled={isPending} className="btn btn-primary mt-5 w-full">
          {isPending ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" aria-hidden="true" />
              正在进入审校台…
            </>
          ) : (
            <>
              开始审校
              <ArrowIcon />
            </>
          )}
        </button>

        <div id="quick-inspect-hint" className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span aria-live="polite">{getQuickDraftSaveMessage(Boolean(text), draftSaveState)}</span>
          <span className="mono-num">{MARKET_LABEL[market]} × {PLATFORM_LABEL[platform]}</span>
        </div>

        <div className="mt-5 grid gap-2 border-t border-border pt-4 text-[11px] text-muted-foreground sm:grid-cols-2">
          <span className="inline-flex items-center gap-1.5"><ShieldIcon />文化雷点与依据</span>
          <span className="inline-flex items-center gap-1.5"><LockIcon />文案不进入 URL</span>
        </div>
      </form>
    </div>
  );
}
