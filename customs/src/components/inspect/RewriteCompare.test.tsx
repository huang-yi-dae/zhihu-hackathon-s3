import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { RewriteCompare } from "./RewriteCompare";

test("日本市场显示中文审校稿与日文定稿双栏及独立复制按钮", () => {
  const html = renderToStaticMarkup(
    <RewriteCompare
      market="jp"
      original="原文"
      rewrite="中文审校稿"
      translation="日本語の定稿"
      toneTips={[]}
      engine="live"
    />,
  );
  assert.match(html, /中文审校稿/);
  assert.match(html, /日文定稿/);
  assert.match(html, /日本語の定稿/);
  assert.match(html, /复制中文审校稿/);
  assert.match(html, /复制日文定稿/);
  assert.match(html, /md:grid-cols-2/);
  assert.doesNotMatch(html, /送检原文/);
  assert.doesNotMatch(html, /md:grid-cols-3/);
});

test("其他市场显示送检原文与中文定稿双栏及独立复制按钮", () => {
  const html = renderToStaticMarkup(
    <RewriteCompare
      market="kr"
      original="韩国市场原文"
      rewrite="中文定稿"
      translation="日本語の定稿"
      toneTips={[]}
      engine="live"
    />,
  );
  assert.match(html, /送检原文/);
  assert.match(html, /韩国市场原文/);
  assert.match(html, /中文定稿/);
  assert.match(html, /复制原文/);
  assert.match(html, /复制定稿/);
  assert.doesNotMatch(html, /日文定稿/);
  assert.doesNotMatch(html, /日本語の定稿/);
});

test("中文稿与日文稿中的待补充占位符使用高亮标记", () => {
  const html = renderToStaticMarkup(
    <RewriteCompare
      market="jp"
      original="原文"
      rewrite="日常护理。\n[待补充：适用肤质]"
      translation="日常ケアです。\n[待補充：適した肌質]"
      toneTips={[]}
      engine="live"
    />,
  );
  assert.match(html, /<mark/);
  assert.match(html, /待补充：适用肤质/);
  assert.match(html, /待補充：適した肌質/);
});

test("日本市场缺失日文定稿时显示说明且不提供日文复制按钮", () => {
  const html = renderToStaticMarkup(
    <RewriteCompare
      market="jp"
      original="原文"
      rewrite="中文审校稿"
      toneTips={[]}
      engine="rules"
    />,
  );
  assert.match(html, /日文定稿暂未生成/);
  assert.match(html, /人工翻译/);
  assert.doesNotMatch(html, /复制日文定稿/);
  assert.match(html, /规则模式/);
});

test("过期报告保留可见标识与修改前复制文案", () => {
  const html = renderToStaticMarkup(
    <RewriteCompare
      market="jp"
      original="原文"
      rewrite="中文审校稿"
      translation="日本語の定稿"
      toneTips={[]}
      engine="live"
      stale
    />,
  );
  assert.match(html, /对应修改前输入/);
  assert.match(html, /复制修改前的中文审校稿/);
  assert.match(html, /复制修改前的日文定稿/);
});
