import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { SkipLink, focusMainContent } from "./SkipLink";

test("SkipLink 渲染可键盘访问的主内容跳转链接", () => {
  const html = renderToStaticMarkup(<SkipLink />);
  assert.match(html, /href="#main-content"/);
  assert.match(html, /跳到主要内容/);
  assert.match(html, /skip-link/);
  assert.match(html, /print:hidden/);
});

test("点击 SkipLink 后聚焦并滚动到 main，而不是只改变 hash", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "document");
  let focused = false;
  let scrolled = false;
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      getElementById(id: string) {
        assert.equal(id, "main-content");
        return {
          focus() {
            focused = true;
          },
          scrollIntoView() {
            scrolled = true;
          },
        };
      },
    },
  });
  try {
    assert.equal(focusMainContent(), true);
    assert.equal(focused, true);
    assert.equal(scrolled, true);
  } finally {
    if (previous) Object.defineProperty(globalThis, "document", previous);
    else Reflect.deleteProperty(globalThis, "document");
  }
});

test("主内容不存在时 SkipLink 不抛出异常", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { getElementById: () => null },
  });
  try {
    assert.equal(focusMainContent(), false);
  } finally {
    if (previous) Object.defineProperty(globalThis, "document", previous);
    else Reflect.deleteProperty(globalThis, "document");
  }
});
