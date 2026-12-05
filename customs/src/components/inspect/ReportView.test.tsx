import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { ReportView } from "./ReportView";
import { RiskOverview } from "./RiskOverview";
import {
  buildReportFileName,
  buildReportMarkdown,
  exportMarkdownReport,
  sanitizeFileName,
} from "@/lib/report-export";
import type { InspectReport, Risk } from "@/lib/analysis/types";

const risks: Risk[] = [
  {
    id: "medical-efficacy",
    severity: "high",
    confidence: 0.96,
    quote: "100%治愈",
    reason: "[医疗功效] 不可宣称治疗结果",
    fix: "删除治疗承诺",
    marketTag: "jp",
    evidenceIds: ["ev-builtin-jp-1"],
  },
  {
    id: "absolute-claim",
    severity: "high",
    confidence: 0.91,
    quote: "零副作用",
    reason: "[绝对化宣称] 安全保证无法举证",
    fix: "改为有条件的测试描述",
    marketTag: "jp",
    evidenceIds: ["ev-builtin-jp-1", "ev-builtin-jp-2"],
  },
  {
    id: "ranking-claim",
    severity: "high",
    confidence: 0.82,
    quote: "全球第一",
    reason: "[排名断言] 缺少第三方证据",
    fix: "补充可查证来源",
    marketTag: "jp",
    evidenceIds: [],
  },
  {
    id: "jp-command-tone",
    severity: "medium",
    confidence: 0.78,
    quote: "赶紧买",
    reason: "[敬语与语气] 命令式表达过于压迫",
    fix: "改为温和邀请",
    marketTag: "jp",
    evidenceIds: ["ev-builtin-jp-2"],
  },
  {
    id: "jp-unlucky-number",
    severity: "low",
    confidence: 0.64,
    quote: "四件套",
    reason: "[数字忌讳] 日本市场忌讳数字 4",
    fix: "改为三件套或五件套",
    marketTag: "jp",
    evidenceIds: [],
  },
];

const original = "这瓶精华100%治愈痘痘肌，零副作用，全球第一。";

const report: InspectReport = {
  verdict: "hold",
  summary: "包含不可举证的医疗与绝对化宣称，原文不宜直接发布。",
  risks,
  rewrite: "日常护理描述。\n[待补充：适用肤质与使用方法]",
  translation: "日常ケアの説明です。\n[待補充：適した肌質と使用方法]",
  toneTips: ["句子短、口语化，一句一个信息点"],
  evidence: [
    {
      id: "ev-builtin-jp-1",
      title: "化妆品效能表示口径",
      url: "https://example.com/cosmetics",
      via: "zhihu",
      author: "测试作者",
    },
    {
      id: "ev-builtin-jp-2",
      title: "日本广告表示实务",
      url: "https://example.com/advertising",
      via: "web",
    },
  ],
  engine: "live",
  evidenceSource: "live",
  confidence: 0.86,
  translationLanguage: "ja",
};

function renderReport(overrides: Partial<InspectReport> = {}) {
  return renderToStaticMarkup(
    <ReportView
      report={{ ...report, ...overrides }}
      original={original}
      market="jp"
      platform="tiktok"
      stale={false}
      loading={false}
      onRerun={() => {}}
      onRerunCurrent={() => {}}
    />,
  );
}

test("报告顶部展示判定、风险总览、整体置信度与顶部导出操作", () => {
  const html = renderReport();
  assert.match(html, /通关章/);
  assert.match(html, /id="risk-overview"/);
  assert.match(html, /风险总览/);
  assert.match(html, /整体置信度/);
  assert.match(html, /86%/);
  assert.match(html, /人工复核/);
  assert.match(html, /导出 \/ 分享/);
  assert.match(html, /导出 Markdown/);
  assert.match(html, /复制分享摘要/);
  assert.match(html, /浏览器打印/);
});

test("桌面报告工作台包含风险目录、风险卡与证据口径三栏", () => {
  const html = renderReport();
  assert.match(html, /风险目录/);
  assert.match(html, /id="risk-1"/);
  assert.match(html, /证据与口径/);
  assert.match(html, /id="evidence-ev-builtin-jp-1"/);
  assert.match(html, /lg:grid-cols-\[190px_minmax\(0,1fr\)_280px\]/);
});

test("零风险时风险总览显示可读空状态", () => {
  const html = renderReport({ risks: [], verdict: "clear", summary: "未命中已知风险。" });
  assert.match(html, /暂未命中已知风险/);
  assert.match(html, /发布前仍建议人工复核/);
});

test("风险总览统计严重度、类别分布并链接 Top3 高危", () => {
  const html = renderToStaticMarkup(<RiskOverview risks={risks} />);
  assert.match(html, /高危/);
  assert.match(html, /中风险/);
  assert.match(html, /提示/);
  assert.match(html, /医疗功效/);
  assert.match(html, /绝对化宣称/);
  assert.match(html, /Top 3 高危/);
  assert.match(html, /href="#risk-1"/);
  assert.match(html, /href="#risk-2"/);
  assert.match(html, /href="#risk-3"/);
  assert.doesNotMatch(html, /href="#risk-4"/);
});

test("风险总览零风险空状态不展示 Top3", () => {
  const html = renderToStaticMarkup(<RiskOverview risks={[]} />);
  assert.match(html, /暂未命中已知风险/);
  assert.doesNotMatch(html, /Top 3 高危/);
});

test("风险总览 Top3 显示原始风险编号且与锚点一致", () => {
  const reordered = [risks[3], risks[0], risks[2], risks[1]];
  const html = renderToStaticMarkup(<RiskOverview risks={reordered} />);
  assert.match(html, /href="#risk-2"[\s\S]*?>02<\/span>/);
  assert.match(html, /href="#risk-4"[\s\S]*?>04<\/span>/);
  assert.match(html, /href="#risk-3"[\s\S]*?>03<\/span>/);
});

test("Markdown 导出包含用户需要的报告字段且不暴露规则与技术字段", () => {
  const markdown = buildReportMarkdown({
    report,
    original,
    market: "jp",
    platform: "tiktok",
    now: new Date(2026, 11, 6, 10, 20, 30),
  });

  assert.match(markdown, /导出时间：2026\/12\/06 10:20:30/);
  assert.match(markdown, /日本 \/ TikTok/);
  assert.match(markdown, /判定：扣关/);
  assert.match(markdown, /包含不可举证的医疗与绝对化宣称/);
  assert.match(markdown, /整体置信度：86%/);
  assert.match(markdown, /## 送检原文/);
  assert.ok(markdown.includes(original));
  assert.match(markdown, /高危 · 置信度 96%/);
  assert.match(markdown, /100%治愈/);
  assert.match(markdown, /删除治疗承诺/);
  assert.match(markdown, /化妆品效能表示口径/);
  assert.match(markdown, /https:\/\/example\.com\/cosmetics/);
  assert.match(markdown, /中文稿/);
  assert.match(markdown, /\[待补充：适用肤质与使用方法\]/);
  assert.match(markdown, /日文稿/);
  assert.match(markdown, /\[待補充：適した肌質と使用方法\]/);
  assert.match(markdown, /运行模式/);
  assert.match(markdown, /实时审校/);
  assert.match(markdown, /不构成法律意见/);
  assert.doesNotMatch(markdown, /medical-efficacy|ev-builtin-jp-1|evidenceSource|marketTag/);
  assert.doesNotMatch(markdown, /"engine"\s*:|"confidence"\s*:/);
});

test("非日本市场导出保留送检原文但不输出日文稿章节", () => {
  const markdown = buildReportMarkdown({
    report: { ...report, translation: "日本語の定稿" },
    original: "韩国市场送检原文",
    market: "kr",
    platform: "tiktok",
    now: new Date(2026, 11, 6, 10, 20, 30),
  });
  assert.match(markdown, /## 送检原文/);
  assert.ok(markdown.includes("韩国市场送检原文"));
  assert.doesNotMatch(markdown, /## 日文稿/);
  assert.doesNotMatch(markdown, /日本語の定稿/);
});

test("导出文件名使用安全字符并保留市场、平台与时间", () => {
  assert.equal(
    buildReportFileName({ market: "jp", platform: "tiktok", now: new Date(2026, 11, 6, 10, 20, 30) }),
    "copy-customs-jp-tiktok-20261206-102030.md",
  );
  const unsafe = sanitizeFileName('../../风险:报告?');
  assert.doesNotMatch(unsafe, /[<>:"/\\|?*]/);
  assert.doesNotMatch(unsafe, /\.\./);
});

test("移动端下载失败时降级复制完整 Markdown", async () => {
  let copiedText = "";
  const result = await exportMarkdownReport(
    { report, original, market: "jp", platform: "tiktok", now: new Date(2026, 11, 6, 10, 20, 30) },
    {
      download: () => false,
      copy: async (text) => {
        copiedText = text;
        return true;
      },
    },
  );

  assert.equal(result, "copied");
  assert.match(copiedText, /Copy Customs/);
  assert.ok(copiedText.includes(original));
  assert.match(copiedText, /不构成法律意见/);
});

test("Markdown 下载成功时不再触发复制降级", async () => {
  let copyCalled = false;
  const result = await exportMarkdownReport(
    { report, original, market: "jp", platform: "tiktok", now: new Date(2026, 11, 6, 10, 20, 30) },
    {
      download: () => true,
      copy: async () => {
        copyCalled = true;
        return true;
      },
    },
  );

  assert.equal(result, "downloaded");
  assert.equal(copyCalled, false);
});
