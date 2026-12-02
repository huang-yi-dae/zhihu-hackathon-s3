"use client";

/** L0 匿名身份与关册：localStorage 外部存储，供 useSyncExternalStore 订阅（Task 8） */

export const ANONYMOUS_ID_KEY = "customs_anonymous_id";
export const GATE_BOOK_KEY = "customs_gate_book";

const MAX_ENTRIES = 20;

export interface GateBookEntry {
  id: string;
  at: number;
  title: string;
  market: string;
  platform: string;
  verdict: string;
  engine: string;
  riskCount: number;
  excerpt: string;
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

export function readGateBook(): GateBookEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(GATE_BOOK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is GateBookEntry =>
        typeof item === "object" && item !== null && "id" in item,
    );
  } catch {
    return [];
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

export function appendGateBook(entry: GateBookEntry): void {
  if (typeof window === "undefined") return;
  const next = [entry, ...readGateBook()].slice(0, MAX_ENTRIES);
  try {
    window.localStorage.setItem(GATE_BOOK_KEY, JSON.stringify(next));
  } catch {
    /* 存储不可用时静默降级，不阻塞主路径 */
  }
  snapshot = {
    ready: true,
    anonymousId: snapshot.anonymousId || getAnonymousId(),
    entries: next,
  };
  emit();
}

export function clearGateBook(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(GATE_BOOK_KEY);
  } catch {
    /* 同上 */
  }
  snapshot = { ...snapshot, ready: true, entries: [] };
  emit();
}
