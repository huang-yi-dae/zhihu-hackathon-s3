import test from "node:test";
import assert from "node:assert/strict";
import { MAX_INSPECT_TEXT_LENGTH } from "@/lib/analysis/types";
import {
  QUICK_DRAFT_KEY,
  clearQuickDraft,
  getQuickDraftSaveMessage,
  parseQuickDraft,
  readQuickDraft,
  saveQuickDraft,
  validateQuickDraft,
  type QuickDraft,
} from "./QuickInspectForm";

class MemoryStorage implements Storage {
  private values = new Map<string, string>();

  get length() {
    return this.values.size;
  }

  clear() {
    this.values.clear();
  }

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  key(index: number) {
    return Array.from(this.values.keys())[index] ?? null;
  }

  removeItem(key: string) {
    this.values.delete(key);
  }

  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
}

function withSessionStorage(run: (storage: MemoryStorage) => void) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
  const storage = new MemoryStorage();
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { sessionStorage: storage },
  });
  try {
    run(storage);
  } finally {
    if (previous) Object.defineProperty(globalThis, "window", previous);
    else Reflect.deleteProperty(globalThis, "window");
  }
}

test("快速草稿按约定键名写入 sessionStorage，并可读取和清除", () => {
  withSessionStorage((storage) => {
    const draft: QuickDraft = {
      text: "这是一条测试文案",
      market: "jp",
      platform: "tiktok",
      autoSubmit: true,
    };
    assert.equal(saveQuickDraft(draft), true);
    assert.equal(storage.getItem(QUICK_DRAFT_KEY), JSON.stringify(draft));
    assert.deepEqual(readQuickDraft(), draft);
    assert.equal(clearQuickDraft(), true);
    assert.equal(storage.getItem(QUICK_DRAFT_KEY), null);
  });
});

test("草稿解析保留模板的 autoSubmit=false，旧草稿默认自动送检", () => {
  const editDraft = {
    text: "模板文案",
    market: "jp",
    platform: "tiktok",
    autoSubmit: false,
  } as QuickDraft & { autoSubmit: boolean };
  assert.deepEqual(parseQuickDraft(JSON.stringify(editDraft)), editDraft);
  assert.deepEqual(
    parseQuickDraft(JSON.stringify({ text: "旧草稿", market: "jp", platform: "tiktok" })),
    { text: "旧草稿", market: "jp", platform: "tiktok", autoSubmit: true },
  );
});

test("草稿保存状态只在实际保存成功时显示已保存", () => {
  assert.equal(
    getQuickDraftSaveMessage(true, "failed"),
    "草稿未能保存，请检查浏览器存储权限。",
  );
  assert.equal(
    getQuickDraftSaveMessage(true, "saved"),
    "草稿已自动保存在当前标签页",
  );
  assert.equal(
    getQuickDraftSaveMessage(false, "idle"),
    "草稿仅保存在当前标签页",
  );
});

test("草稿解析拒绝损坏 JSON 与非法市场、平台", () => {
  assert.equal(parseQuickDraft("{"), null);
  assert.equal(parseQuickDraft(JSON.stringify({ text: "文案", market: "us", platform: "tiktok" })), null);
  assert.equal(parseQuickDraft(JSON.stringify({ text: "文案", market: "jp", platform: "wechat" })), null);
  assert.equal(parseQuickDraft(JSON.stringify({ text: 42, market: "jp", platform: "tiktok" })), null);
});

test("快速送检校验空文案与 2000 字边界", () => {
  assert.equal(validateQuickDraft({ text: "   " }), "请先粘贴要送检的文案。");
  assert.equal(
    validateQuickDraft({ text: "a".repeat(MAX_INSPECT_TEXT_LENGTH + 1) }),
    `文案超过 ${MAX_INSPECT_TEXT_LENGTH} 字，请精简后再送检。`,
  );
  assert.equal(
    validateQuickDraft({ text: "a".repeat(MAX_INSPECT_TEXT_LENGTH) }),
    null,
  );
});
