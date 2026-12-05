import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { RewriteCompare } from "./RewriteCompare";
test("存在日文定稿时显示第三栏与独立复制按钮", () => {
  const html = renderToStaticMarkup(
    <RewriteCompare
      original="原文"
      rewrite="中文定稿"
      translation="日本語の定稿"
      toneTips={[]}
      engine="live"
    />,
  );
  assert.match(html, /日文定稿/);
  assert.match(html, /日本語の定稿/);
  assert.match(html, /复制日文定稿/);
  assert.match(html, /md:grid-cols-3/);
});
test("没有日文定稿时隐藏日文栏与复制按钮", () => {
  const html = renderToStaticMarkup(
    <RewriteCompare
      original="原文"
      rewrite="中文定稿"
      toneTips={[]}
      engine="rules"
    />,
  );
  assert.doesNotMatch(html, /日文定稿/);
  assert.doesNotMatch(html, /md:grid-cols-3/);
});
