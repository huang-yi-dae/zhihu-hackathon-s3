import test from "node:test";
import assert from "node:assert/strict";
import {
  appendGateBook,
  clearGateBook,
  getPreferencesSnapshot,
  readGateBook,
  savePreferences,
  type GateBookEntry,
} from "./anonymous";

class MemoryStorage {
  private values = new Map<string, string>();
  failWrite = false;
  failRemove = false;

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    if (this.failWrite) throw new Error("quota exceeded");
    this.values.set(key, value);
  }

  removeItem(key: string) {
    if (this.failRemove) throw new Error("storage denied");
    this.values.delete(key);
  }
}

function installWindow(storage: MemoryStorage) {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    writable: true,
    value: {
      localStorage: storage,
      addEventListener() {},
      removeEventListener() {},
    },
  });
}

const validEntry: GateBookEntry = {
  id: "entry-1",
  at: 1,
  title: "测试记录",
  text: "完整文案",
  market: "jp",
  platform: "tiktok",
  verdict: "hold",
  engine: "rules",
  riskCount: 1,
  excerpt: "完整",
};

test("关册读取丢弃损坏记录，并保留没有 text 的旧记录", () => {
  const storage = new MemoryStorage();
  storage.setItem("customs_gate_book", JSON.stringify([
    validEntry,
    { id: "broken" },
    { ...validEntry, id: "legacy", text: undefined },
  ]));
  installWindow(storage);

  const entries = readGateBook();
  assert.equal(entries.length, 2);
  assert.equal(entries[0].id, "entry-1");
  assert.equal(entries[1].id, "legacy");
  assert.equal(entries[1].text, undefined);
});

test("关册写入失败时返回 false，不假装保存成功", () => {
  const storage = new MemoryStorage();
  storage.failWrite = true;
  installWindow(storage);
  assert.equal(appendGateBook(validEntry), false);
});

test("关册清空失败时返回 false，不假装已清空", () => {
  const storage = new MemoryStorage();
  storage.failRemove = true;
  installWindow(storage);
  assert.equal(clearGateBook(), false);
});

test("偏好保存失败时返回 false，且不提交内存快照", () => {
  const storage = new MemoryStorage();
  storage.failWrite = true;
  installWindow(storage);
  assert.equal(savePreferences({ market: "kr", platform: "x" }), false);
  assert.equal(getPreferencesSnapshot(), null);
});

test("偏好保存成功后同步更新内存快照", () => {
  const storage = new MemoryStorage();
  installWindow(storage);
  assert.equal(savePreferences({ market: "sea", platform: "brand" }), true);
  assert.deepEqual(getPreferencesSnapshot(), { market: "sea", platform: "brand" });
});
