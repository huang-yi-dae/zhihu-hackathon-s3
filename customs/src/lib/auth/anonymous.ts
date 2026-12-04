"use client";

/** L0 匿名身份与关册：localStorage 外部存储，供 useSyncExternalStore 订阅（Task 8） */

import { useSyncExternalStore } from "react";
import { isMarket, isPlatform, type Market, type Platform } from "../analysis/types";

export const ANONYMOUS_ID_KEY = "customs_anonymous_id";
export const GATE_BOOK_KEY = "customs_gate_book";
export const PREFERENCES_KEY = "customs_preferences";

const MAX_ENTRIES = 20;

export interface GateBookEntry {
  id: string;
  at: number;
  title: string;
  /** 完整送检文案，供关册记录一键回看；早期记录可能没有。 */
  text?: string;
  market: string;
  platform: string;
  verdict: string;
  engine: string;
  riskCount: number;
  excerpt: string;
}

export interface InspectPreferences {
  market: Market;
  platform: Platform;
}

export interface GateBookState {
  ready: boolean;
  anonymousId: string;
  entries: GateBookEntry[];
}

const SERVER_STATE: GateBookState = {
  ready: false,
  anonymousId: "",
  entries: [],
};

let snapshot: GateBookState = SERVER_STATE;
const listeners = new Set<() => void>();

function randomId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** 读取或创建匿名 ID；同一浏览器刷新后保持不变。 */
export function getAnonymousId(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(ANONYMOUS_ID_KEY);
    if (existing) return existing;
    const created = `anon_${randomId()}`;
    window.localStorage.setItem(ANONYMOUS_ID_KEY, created);
    return created;
  } catch {
    return "";
  }
}

function normalizeGateBookEntry(value: unknown): GateBookEntry | null {
  if (typeof value !== "object" || value === null) return null;
  const item = value as Record<string, unknown>;
  if (
    typeof item.id !== "string" || !item.id.trim() ||
    typeof item.at !== "number" || !Number.isFinite(item.at) ||
    typeof item.title !== "string" ||
    typeof item.market !== "string" ||
    typeof item.platform !== "string" ||
    typeof item.verdict !== "string" ||
    typeof item.engine !== "string" ||
    typeof item.riskCount !== "number" || !Number.isFinite(item.riskCount) ||
    typeof item.excerpt !== "string" ||
    (item.text !== undefined && typeof item.text !== "string")
  ) {
    return null;
  }
  return {
    id: item.id,
    at: item.at,
    title: item.title,
    text: item.text as string | undefined,
    market: item.market,
    platform: item.platform,
    verdict: item.verdict,
    engine: item.engine,
    riskCount: item.riskCount,
    excerpt: item.excerpt,
  };
}

export function readGateBook(): GateBookEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(GATE_BOOK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      const entry = normalizeGateBookEntry(item);
      return entry ? [entry] : [];
    });
  } catch {
    return [];
  }
}

/** 按 id 取关册记录（用于 ?entry= 回看）。 */
export function findGateBookEntry(id: string): GateBookEntry | undefined {
  return readGateBook().find((entry) => entry.id === id);
}

/** 上次送检用的市场与平台；没有或损坏时返回 null。 */
export function readPreferences(): InspectPreferences | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PREFERENCES_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (
      typeof parsed !== "object" || parsed === null ||
      !isMarket((parsed as { market?: unknown }).market) ||
      !isPlatform((parsed as { platform?: unknown }).platform)
    ) {
      return null;
    }
    return {
      market: (parsed as { market: Market }).market,
      platform: (parsed as { platform: Platform }).platform,
    };
  } catch {
    return null;
  }
}

let preferencesCache: InspectPreferences | null = null;
let preferencesLoaded = false;
const preferenceListeners = new Set<() => void>();

/** useSyncExternalStore 的客户端快照：首次读取后缓存，savePreferences 时同步更新。 */
export function getPreferencesSnapshot(): InspectPreferences | null {
  if (!preferencesLoaded && typeof window !== "undefined") {
    preferencesCache = readPreferences();
    preferencesLoaded = true;
  }
  return preferencesCache;
}

export function getPreferencesServerSnapshot(): InspectPreferences | null {
  return null;
}

function emitPreferences() {
  for (const listener of preferenceListeners) listener();
}

function subscribePreferences(listener: () => void) {
  preferenceListeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== PREFERENCES_KEY && event.key !== null) return;
    preferencesCache = readPreferences();
    preferencesLoaded = true;
    emitPreferences();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    preferenceListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** 上次口径：服务端渲染与水合阶段为 null，挂载后读到本机保存值再重渲染，避免水合不一致。 */
export function usePreferences(): InspectPreferences | null {
  return useSyncExternalStore(
    subscribePreferences,
    getPreferencesSnapshot,
    getPreferencesServerSnapshot,
  );
}

export function savePreferences(preferences: InspectPreferences): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
    preferencesCache = preferences;
    preferencesLoaded = true;
    emitPreferences();
    return true;
  } catch {
    /* 存储不可用时保留当前表单，不阻塞主路径 */
    return false;
  }
}

function emit() {
  for (const listener of listeners) listener();
}

function load() {
  snapshot = {
    ready: true,
    anonymousId: getAnonymousId(),
    entries: readGateBook(),
  };
}

export function subscribeGateBook(listener: () => void): () => void {
  if (!snapshot.ready && typeof window !== "undefined") {
    load();
  }
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === GATE_BOOK_KEY || event.key === ANONYMOUS_ID_KEY) {
      load();
      emit();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getGateBookSnapshot(): GateBookState {
  return snapshot;
}

export function getGateBookServerSnapshot(): GateBookState {
  return SERVER_STATE;
}

export function appendGateBook(entry: GateBookEntry): boolean {
  if (typeof window === "undefined") return false;
  const next = [entry, ...readGateBook()].slice(0, MAX_ENTRIES);
  try {
    window.localStorage.setItem(GATE_BOOK_KEY, JSON.stringify(next));
  } catch {
    return false;
  }
  snapshot = {
    ready: true,
    anonymousId: snapshot.anonymousId || getAnonymousId(),
    entries: next,
  };
  emit();
  return true;
}

export function clearGateBook(): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.removeItem(GATE_BOOK_KEY);
  } catch {
    return false;
  }
  snapshot = { ...snapshot, ready: true, entries: [] };
  emit();
  return true;
}
