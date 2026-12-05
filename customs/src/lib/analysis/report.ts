/** 报告归一化与置信度计算：纯函数，兼容 0.2.0 及更早的报告结构。 */

import {
  isMarket,
  type Engine,
  type Evidence,
  type EvidenceSource,
  type InspectReport,
  type Market,
  type Risk,
  type Severity,
  type Verdict,
} from "./types";

const SEVERITIES: Severity[] = ["high", "medium", "low"];
const VERDICTS: Verdict[] = ["clear", "recheck", "hold"];
const VERDICT_RANK: Record<Verdict, number> = { clear: 0, recheck: 1, hold: 2 };
const ENGINES: Engine[] = ["live", "demo", "rules"];
const EVIDENCE_SOURCES: EvidenceSource[] = ["live", "partial", "mock"];

const RULE_CONFIDENCE: Record<Severity, number> = {
  high: 0.95,
  medium: 0.8,
  low: 0.6,
};

const SEVERITY_WEIGHT: Record<Severity, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

export const DEFAULT_LLM_CONFIDENCE = 0.7;
export const EMPTY_REPORT_CONFIDENCE = 0.72;

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function clampConfidence(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_LLM_CONFIDENCE;
  return Math.min(1, Math.max(0, value));
}

/** 接受 0–1、0–100 与 "82%" 三种模型常见输出，并夹紧到 0–1。 */
export function normalizeConfidenceValue(value: unknown): number {
  if (typeof value === "number") return clampConfidence(value);
  if (typeof value !== "string" || !value.trim()) return DEFAULT_LLM_CONFIDENCE;
  const normalized = value.trim();
  const isPercent = normalized.endsWith("%");
  const parsed = Number.parseFloat(isPercent ? normalized.slice(0, -1) : normalized);
  if (!Number.isFinite(parsed)) return DEFAULT_LLM_CONFIDENCE;
  const scaled = isPercent || Math.abs(parsed) > 1 ? parsed / 100 : parsed;
  return clampConfidence(scaled);
}

export function confidenceForRuleRisk(severity: Severity): number {
  return RULE_CONFIDENCE[severity] ?? RULE_CONFIDENCE.medium;
}

export function confidenceForLlmRisk(
  value: unknown,
  severity: Severity = "medium",
): number {
  if (value === undefined || value === null || value === "") {
    return confidenceForRuleRisk(severity) * 0.75;
  }
  return normalizeConfidenceValue(value);
}

/** 严重度越高，对整体置信度影响越大；空报告使用保守的固定基线。 */
export function reportConfidence(risks: Risk[]): number {
  if (!risks.length) return EMPTY_REPORT_CONFIDENCE;
  const weighted = risks.reduce(
    (total, risk) => {
      const weight = SEVERITY_WEIGHT[risk.severity] ?? SEVERITY_WEIGHT.medium;
      return {
        weight: total.weight + weight,
        value: total.value + clampConfidence(risk.confidence) * weight,
      };
    },
    { weight: 0, value: 0 },
  );
  return Math.round((weighted.value / weighted.weight) * 100) / 100;
}

function stableBuiltinId(title: string, url: string): string {
  const source = `${title}\n${url}`;
  let hash = 2166136261;
  for (let index = 0; index < source.length; index += 1) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `ev-builtin-${(hash >>> 0).toString(36)}`;
}

export function normalizeEvidence(value: unknown, fallbackId = ""): Evidence {
  const row = asRecord(value);
  const title = asString(row.title, "未命名依据");
  const url = asString(row.url);
  const id = asString(row.id) || asString(fallbackId) || stableBuiltinId(title, url);
  return {
    id,
    title,
    url,
    via: row.via === "web" ? "web" : "zhihu",
    author: asString(row.author) || undefined,
  };
}

export interface NormalizeRiskFallback {
  id?: string;
  marketTag?: Market;
  confidence?: unknown;
  evidenceIds?: unknown;
}

function normalizeEvidenceIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [
    ...new Set(
      value
        .filter((id): id is string => typeof id === "string" && Boolean(id.trim()))
        .map((id) => id.trim()),
    ),
  ];
}

export function normalizeRisk(
  value: unknown,
  fallback: NormalizeRiskFallback | Market = {},
  index = 0,
): Risk {
  const row = asRecord(value);
  const options: NormalizeRiskFallback =
    typeof fallback === "string" ? { marketTag: fallback } : fallback;
  const severity = SEVERITIES.includes(row.severity as Severity)
    ? (row.severity as Severity)
    : "medium";
  const marketTag = isMarket(row.marketTag)
    ? row.marketTag
    : options.marketTag ?? "jp";
  const confidence = row.confidence === undefined
    ? options.confidence === undefined
      ? confidenceForRuleRisk(severity)
      : confidenceForLlmRisk(options.confidence, severity)
    : confidenceForLlmRisk(row.confidence, severity);

  return {
    id: asString(row.id) || asString(options.id) || `risk-${index + 1}`,
    severity,
    confidence,
    quote: asString(row.quote),
    reason: asString(row.reason, "待人工复核的风险点"),
    fix: asString(row.fix, "按目标市场习惯调整表述"),
    marketTag,
    evidenceIds: normalizeEvidenceIds(row.evidenceIds ?? options.evidenceIds),
  };
}

interface EvidenceTopicRule {
  ruleIds: string[];
  categories: string[];
  evidenceKeywords: string[];
}

const EVIDENCE_TOPIC_RULES: EvidenceTopicRule[] = [
  {
    ruleIds: ["medical-efficacy", "jp-cosmetic-claim"],
    categories: ["医疗功效", "药机法口径"],
    evidenceKeywords: ["药机法", "效果词"],
  },
  {
    ruleIds: ["absolute-claim", "ranking-claim"],
    categories: ["绝对化宣称", "排名断言"],
    evidenceKeywords: ["景品表示法", "第一", "最强"],
  },
  {
    ruleIds: ["jp-command-tone", "jp-overfamiliar"],
    categories: ["敬语与语气", "称呼距离"],
    evidenceKeywords: ["消费者", "话术", "催单"],
  },
  {
    ruleIds: ["fake-organic", "kr-ad-disclosure"],
    categories: ["广告披露"],
    evidenceKeywords: ["内돈", "自费", "暗广告", "广告标注"],
  },
];

function evidenceTopicForRisk(risk: Risk): EvidenceTopicRule | undefined {
  const category = risk.reason.match(/^\s*\[([^\]]+)\]/)?.[1];
  return EVIDENCE_TOPIC_RULES.find((topic) => (
    topic.ruleIds.includes(risk.id) || (category ? topic.categories.includes(category) : false)
  ));
}

function evidenceKeywordsForRisk(risk: Risk): string[] {
  return evidenceTopicForRisk(risk)?.evidenceKeywords ?? [];
}

/** 实时检索只使用显式映射的窄关键词；没有精确映射时不生成查询。 */
export function evidenceSearchKeywords(risks: Risk[]): string[] {
  return [...new Set(risks.flatMap(evidenceKeywordsForRisk))];
}

/** 按 rule id/category 的显式映射关联依据；无匹配时返回空数组。 */
export function matchEvidenceIds(risk: Risk, evidence: Evidence[]): string[] {
  const keywords = evidenceKeywordsForRisk(risk);
  if (!keywords.length) return [];

  return evidence
    .filter((item) => {
      const title = item.title.normalize("NFKC").toLowerCase();
      return keywords.some((keyword) => title.includes(keyword.normalize("NFKC").toLowerCase()));
    })
    .map((item) => item.id);
}

export interface NormalizeReportFallback {
  market?: Market;
  engine?: Engine;
  evidenceSource?: EvidenceSource;
}

export function normalizeReport(
  value: unknown,
  fallback: NormalizeReportFallback = {},
): InspectReport {
  const row = asRecord(value);
  const rawRisks = Array.isArray(row.risks) ? row.risks : [];
  const explicitMarket = isMarket(row.market)
    ? row.market
    : isMarket(row.marketTag)
      ? row.marketTag
      : undefined;
  const reportMarket = explicitMarket ?? fallback.market;
  const evidence = Array.isArray(row.evidence)
    ? row.evidence.map((item, index) => normalizeEvidence(item, `ev-builtin-report-${index + 1}`))
    : [];
  const validEvidenceIds = new Set(evidence.map((item) => item.id));
  const risks = rawRisks.map((risk, index) => {
    const normalized = normalizeRisk(risk, { marketTag: reportMarket }, index);
    return {
      ...normalized,
      evidenceIds: normalized.evidenceIds.filter((id) => validEvidenceIds.has(id)),
    };
  });
  const computedVerdict: Verdict = risks.some((risk) => risk.severity === "high")
    ? "hold"
    : risks.length
      ? "recheck"
      : "clear";
  const declaredVerdict = VERDICTS.includes(row.verdict as Verdict)
    ? (row.verdict as Verdict)
    : computedVerdict;
  const verdict = VERDICT_RANK[declaredVerdict] >= VERDICT_RANK[computedVerdict]
    ? declaredVerdict
    : computedVerdict;
  const engine = ENGINES.includes(row.engine as Engine)
    ? (row.engine as Engine)
    : fallback.engine ?? "rules";
  const translation = asString(row.translation);
  const explicitJapanRisks = rawRisks.length > 0 && rawRisks.every(
    (risk) => asRecord(risk).marketTag === "jp",
  );
  const japanContext = explicitMarket
    ? explicitMarket === "jp"
    : fallback.market
      ? fallback.market === "jp"
      : explicitJapanRisks;
  const report: InspectReport = {
    verdict,
    summary: asString(row.summary, "报告待人工复核"),
    risks,
    rewrite: asString(row.rewrite),
    toneTips: Array.isArray(row.toneTips)
      ? row.toneTips
          .filter((tip): tip is string => typeof tip === "string" && Boolean(tip.trim()))
          .map((tip) => tip.trim())
      : [],
    evidence,
    engine,
    confidence: reportConfidence(risks),
    evidenceSource: engine === "demo"
      ? "mock"
      : EVIDENCE_SOURCES.includes(row.evidenceSource as EvidenceSource)
        ? (row.evidenceSource as EvidenceSource)
        : fallback.evidenceSource,
  };
  if (
    translation
    && japanContext
    && (row.translationLanguage === "ja" || row.translationLanguage === undefined)
  ) {
    report.translation = translation;
    report.translationLanguage = "ja";
  }
  return report;
}
