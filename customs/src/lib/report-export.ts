import {
  ENGINE_LABEL,
  ENGINE_NOTE,
  MARKET_LABEL,
  PLATFORM_LABEL,
  SEVERITY_LABEL,
  VERDICT_LABEL,
  type Evidence,
  type InspectReport,
  type Market,
  type Platform,
  type Risk,
} from "@/lib/analysis/types";

export const REPORT_NON_LEGAL_NOTE =
  "本报告由自动化工具生成，仅供内容风险参考，不构成法律意见。发布前请结合目标市场最新法规与平台政策人工复核。";

export interface ReportExportInput {
  report: InspectReport;
  original: string;
  market: Market;
  platform: Platform;
  now?: Date;
}

export interface ReportExportDependencies {
  download?: (content: string, fileName: string) => boolean;
  copy?: (text: string) => Promise<boolean>;
}

export type MarkdownExportResult = "downloaded" | "copied" | "failed";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatReportTime(date: Date): string {
  return [
    `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())}`,
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`,
  ].join(" ");
}

export function sanitizeFileName(value: string): string {
  const sanitized = value
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[.\s-]+|[.\s-]+$/g, "")
    .slice(0, 80);
  return sanitized || "report";
}

export function buildReportFileName({
  market,
  platform,
  now = new Date(),
}: Pick<ReportExportInput, "market" | "platform" | "now">): string {
  const stamp = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
  ].join("") + `-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return sanitizeFileName(`copy-customs-${market}-${platform}-${stamp}.md`);
}

function categoryOf(risk: Risk): string | null {
  return risk.reason.match(/^\s*\[([^\]]+)\]/)?.[1] ?? null;
}

function reasonWithoutCategory(risk: Risk): string {
  return risk.reason.replace(/^\s*\[[^\]]+\]\s*/, "").trim() || "待人工复核";
}

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function linkedEvidence(risk: Risk, evidence: Evidence[]): string {
  if (risk.evidenceIds.length === 0) return "无关联依据，请人工复核。";
  const byId = new Map(evidence.map((item) => [item.id, item]));
  const matches = risk.evidenceIds
    .map((id) => byId.get(id))
    .filter((item): item is Evidence => Boolean(item));
  if (matches.length === 0) return "关联依据缺失，请人工复核。";
  return matches.map((item) => `[${item.title}](${item.url})`).join("、");
}

export function buildReportMarkdown({
  report,
  original,
  market,
  platform,
  now = new Date(),
}: ReportExportInput): string {
  const lines: string[] = [
    "# Copy Customs 内容风险报告",
    "",
    `- 导出时间：${formatReportTime(now)}`,
    `- 市场 / 平台：${MARKET_LABEL[market]} / ${PLATFORM_LABEL[platform]}`,
    `- 判定：${VERDICT_LABEL[report.verdict]}`,
    `- 整体置信度：${percent(report.confidence)}`,
    "",
    "## 送检原文",
    original || "未提供送检原文。",
    "",
    "## 摘要",
    report.summary || "暂无摘要。",
    "",
    "## 风险清单",
  ];

  if (report.risks.length === 0) {
    lines.push("未命中已知风险。发布前仍建议人工复核。", "");
  } else {
    report.risks.forEach((risk, index) => {
      const category = categoryOf(risk);
      lines.push(
        `### ${index + 1}. ${SEVERITY_LABEL[risk.severity]} · 置信度 ${percent(risk.confidence)}`,
      );
      if (category) lines.push(`- 类别：${category}`);
      lines.push(`- 原文引用：${risk.quote || "未提供原文引用"}`);
      lines.push(`- 原因：${reasonWithoutCategory(risk)}`);
      lines.push(`- 改法：${risk.fix}`);
      lines.push(`- 关联依据：${linkedEvidence(risk, report.evidence)}`);
      lines.push("");
    });
  }

  lines.push(
    "## 中文稿",
    report.rewrite || "暂无中文稿。",
    "",
  );

  if (market === "jp") {
    lines.push(
      "## 日文稿",
      report.translation || "日文定稿暂未生成，请人工补充。",
      "",
    );
  }

  lines.push("## 依据");

  if (report.evidence.length === 0) {
    lines.push("暂无可引用依据，请人工复核。", "");
  } else {
    report.evidence.forEach((item, index) => {
      const source = item.via === "zhihu" ? "知乎" : "全网";
      const author = item.author ? ` / ${item.author}` : "";
      lines.push(`${index + 1}. [${item.title}](${item.url}) — ${source}${author}`);
    });
    lines.push("");
  }

  lines.push(
    "## 运行模式",
    `${ENGINE_LABEL[report.engine]}：${ENGINE_NOTE[report.engine]}`,
    "",
    "## 非法律意见",
    REPORT_NON_LEGAL_NOTE,
    "",
  );

  return lines.join("\n");
}

export function buildShareSummary({
  report,
  market,
  platform,
}: ReportExportInput): string {
  const counts = {
    high: report.risks.filter((risk) => risk.severity === "high").length,
    medium: report.risks.filter((risk) => risk.severity === "medium").length,
    low: report.risks.filter((risk) => risk.severity === "low").length,
  };
  const topRisks = report.risks
    .filter((risk) => risk.severity === "high")
    .slice(0, 3);

  return [
    "【Copy Customs 风险摘要】",
    `${MARKET_LABEL[market]} / ${PLATFORM_LABEL[platform]} · ${VERDICT_LABEL[report.verdict]}`,
    report.summary,
    `风险：高危 ${counts.high} · 中风险 ${counts.medium} · 提示 ${counts.low}`,
    `整体置信度：${percent(report.confidence)}`,
    topRisks.length > 0
      ? `高危重点：${topRisks.map((risk, index) => `${index + 1}. ${reasonWithoutCategory(risk)}`).join("；")}`
      : "暂无高危风险。",
    REPORT_NON_LEGAL_NOTE,
  ].join("\n");
}

export function downloadTextFile(content: string, fileName: string): boolean {
  if (
    typeof document === "undefined"
    || typeof window === "undefined"
    || typeof URL.createObjectURL !== "function"
  ) {
    return false;
  }

  try {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    return true;
  } catch {
    return false;
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 非安全上下文或用户拒绝时，继续尝试旧版复制接口。
    }
  }

  if (typeof document === "undefined") return false;
  const fallback = document.createElement("textarea");
  fallback.value = text;
  fallback.setAttribute("readonly", "");
  fallback.setAttribute("aria-hidden", "true");
  fallback.style.position = "fixed";
  fallback.style.opacity = "0";
  fallback.style.pointerEvents = "none";
  document.body.appendChild(fallback);
  fallback.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  fallback.remove();
  return copied;
}

export async function exportMarkdownReport(
  input: ReportExportInput,
  dependencies: ReportExportDependencies = {},
): Promise<MarkdownExportResult> {
  const content = buildReportMarkdown(input);
  const fileName = buildReportFileName(input);
  const download = dependencies.download ?? downloadTextFile;
  const copy = dependencies.copy ?? copyTextToClipboard;

  try {
    if (download(content, fileName)) return "downloaded";
  } catch {
    // 某些移动浏览器会直接抛错，统一进入复制降级。
  }

  try {
    return await copy(content) ? "copied" : "failed";
  } catch {
    return "failed";
  }
}

export async function copyShareSummary(
  input: ReportExportInput,
  copy: (text: string) => Promise<boolean> = copyTextToClipboard,
): Promise<boolean> {
  return copy(buildShareSummary(input));
}
