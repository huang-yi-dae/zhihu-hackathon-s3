/** inspect 编排：规则 → 依据检索 → LLM(live) → demo 预烘焙 / rules 兜底（Task 5） */

import { getSample } from "../data/samples";
import {
  buildInspectSystemPrompt,
  buildInspectUserPrompt,
  platformToneTips,
} from "../framework/customs";
import { llmChat } from "../llm/client";
import { searchEvidenceDetailed } from "../zhihu/client";
import { ruleHintLines, runSignals } from "./signals";
import {
  findUnsupportedFacts,
  findUnsupportedTranslationFacts,
  normalizeCompareText,
} from "./facts";
import {
  confidenceForLlmRisk,
  evidenceSearchKeywords,
  matchEvidenceIds,
  normalizeRisk,
  reportConfidence,
} from "./report";
import type {
  Evidence,
  EvidenceSource,
  InspectReport,
  InspectRequest,
  Risk,
  Severity,
  Verdict,
} from "./types";

export { matchEvidenceIds };

const SEVERITIES: Severity[] = ["high", "medium", "low"];
const VERDICT_RANK: Record<Verdict, number> = { clear: 0, recheck: 1, hold: 2 };

function verdictFromRisks(risks: Risk[]): Verdict {
  if (risks.some((risk) => risk.severity === "high")) return "hold";
  if (risks.length > 0) return "recheck";
  return "clear";
}

function summaryFromRisks(risks: Risk[], verdict: Verdict): string {
  if (verdict === "clear") {
    return "本次检查未命中已知雷点，可按平台调性发布；建议发布前再人工确认一次事实性数据。";
  }
  const high = risks.filter((r) => r.severity === "high").length;
  const medium = risks.filter((r) => r.severity === "medium").length;
  const parts = [`共命中 ${risks.length} 条雷点`];
  if (high) parts.push(`其中高危 ${high} 条`);
  if (medium) parts.push(`中风险 ${medium} 条`);
  return `${parts.join("，")}；${
    verdict === "hold" ? "原文不建议直接发布" : "按建议调整后可再送检"
  }。`;
}

function rulesRewrite(text: string, risks: Risk[]): string {
  if (!risks.length) {
    return `${text}\n\n【未发现已知雷点】可直接按平台调性微调语气后发布。`;
  }
  const steps = risks
    .map((risk, index) => `${index + 1}. 删改「${risk.quote}」→ ${risk.fix}`)
    .join("\n");
  return `【修改清单】以下为可执行修改步骤\n${steps}\n\n【原文】\n${text}`;
}

export function rulesFallback(
  text: string,
  req: InspectRequest,
  risks: Risk[],
  evidence: Evidence[],
  evidenceSource: EvidenceSource = "mock",
): InspectReport {
  const normalizedRisks = risks
    .map((risk, index) => normalizeRisk(risk, { marketTag: req.market }, index))
    .map((risk) => ({
      ...risk,
      evidenceIds: matchEvidenceIds(risk, evidence),
    }));
  const verdict = verdictFromRisks(normalizedRisks);
  return {
    verdict,
    summary: summaryFromRisks(normalizedRisks, verdict),
    risks: normalizedRisks,
    rewrite: rulesRewrite(text, normalizedRisks),
    toneTips: platformToneTips(req.platform, req.market),
    evidence,
    evidenceSource,
    engine: "rules",
    confidence: reportConfidence(normalizedRisks),
  };
}

interface LlmShape {
  verdict?: string;
  summary?: string;
  risks?: Array<{
    severity?: string;
    confidence?: unknown;
    quote?: string;
    reason?: string;
    fix?: string;
    evidenceIds?: unknown;
  }>;
  rewrite?: string;
  translation?: unknown;
  toneTips?: unknown;
}

function stripCodeFence(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  return (fenced ? fenced[1] : raw).trim();
}

/** 解析 LLM 输出；quote 必须逐字出自原文，否则丢弃该条，防止编造引用。 */
export function parseLlmReport(
  raw: string,
  text: string,
  req: InspectRequest,
  ruleRisks: Risk[],
  evidence: Evidence[],
  evidenceSource: EvidenceSource = "mock",
): InspectReport | null {
  let parsed: LlmShape;
  try {
    parsed = JSON.parse(stripCodeFence(raw)) as LlmShape;
  } catch {
    return null;
  }

  const rewrite = typeof parsed.rewrite === "string" ? parsed.rewrite.trim() : "";
  if (!rewrite || findUnsupportedFacts(text, rewrite).length) return null;

  const llmRisks: Risk[] = [];
  if (Array.isArray(parsed.risks)) {
    for (const [index, item] of parsed.risks.entries()) {
      const quote = typeof item?.quote === "string" ? item.quote.trim() : "";
      if (!quote || !text.includes(quote)) continue;
      const severity = SEVERITIES.includes(item?.severity as Severity)
        ? (item!.severity as Severity)
        : "medium";
      const normalized: Risk = {
        id: `llm-${index + 1}`,
        severity,
        confidence: confidenceForLlmRisk(item?.confidence, severity),
        quote,
        reason: typeof item?.reason === "string" && item.reason.trim()
          ? item.reason.trim()
          : "LLM 标注的风险点",
        fix: typeof item?.fix === "string" && item.fix.trim()
          ? item.fix.trim()
          : "按目标市场习惯改写该表述",
        marketTag: req.market,
        evidenceIds: [],
      };
      llmRisks.push({
        ...normalized,
        evidenceIds: matchEvidenceIds(normalized, evidence),
      });
    }
  }

  // 同一 quote 只保留一条：规则字段优先，严重度取规则与模型的更高值。
  const merged = [...llmRisks];
  for (const [index, rawRuleRisk] of ruleRisks.entries()) {
    const ruleRisk = normalizeRisk(rawRuleRisk, { marketTag: req.market }, index);
    const existingIndex = merged.findIndex((risk) => risk.quote === ruleRisk.quote);
    if (existingIndex === -1) {
      merged.push({
        ...ruleRisk,
        evidenceIds: matchEvidenceIds(ruleRisk, evidence),
      });
      continue;
    }
    const existing = merged[existingIndex];
    merged[existingIndex] = {
      ...ruleRisk,
      severity: SEVERITIES.indexOf(ruleRisk.severity) <= SEVERITIES.indexOf(existing.severity)
        ? ruleRisk.severity
        : existing.severity,
      evidenceIds: matchEvidenceIds(ruleRisk, evidence),
    };
  }
  merged.sort(
    (a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity),
  );

  const declared = parsed.verdict;
  const computed = verdictFromRisks(merged);
  const verdict: Verdict =
    declared === "hold" || declared === "recheck" || declared === "clear"
      ? VERDICT_RANK[declared] >= VERDICT_RANK[computed]
        ? declared
        : computed
      : computed;

  const toneTips = Array.isArray(parsed.toneTips)
    ? parsed.toneTips
        .filter((tip): tip is string => typeof tip === "string" && tip.trim().length > 0)
        .map((tip) => tip.trim())
    : [];

  const candidateTranslation = typeof parsed.translation === "string" ? parsed.translation.trim() : "";
  const translation = req.market === "jp" && candidateTranslation
    && !findUnsupportedTranslationFacts(text, rewrite, candidateTranslation).length
    ? candidateTranslation
    : "";
  return {
    verdict,
    summary:
      typeof parsed.summary === "string" && parsed.summary.trim()
        ? parsed.summary.trim()
        : summaryFromRisks(merged, verdict),
    risks: merged,
    rewrite,
    toneTips: toneTips.length
      ? toneTips
      : platformToneTips(req.platform, req.market),
    evidence,
    evidenceSource,
    engine: "live",
    confidence: reportConfidence(merged),
    ...(req.market === "jp" && translation ? { translation, translationLanguage: "ja" as const } : {}),
  };
}

export async function inspectCopy(req: InspectRequest): Promise<InspectReport> {
  const sample = req.sampleId ? getSample(req.sampleId) : undefined;
  const text = (req.text || sample?.text || "").trim();
  if (!text) {
    throw new Error("empty_text");
  }

  const ruleRisks = runSignals(text, req.market);
  const { items: evidence, source: evidenceSource } = await searchEvidenceDetailed(
    req.market,
    evidenceSearchKeywords(ruleRisks),
  );

  const raw = await llmChat([
    { role: "system", content: buildInspectSystemPrompt(req.market, req.platform) },
    { role: "user", content: buildInspectUserPrompt(text, ruleHintLines(ruleRisks), evidence) },
  ]);

  if (raw) {
    const live = parseLlmReport(raw, text, req, ruleRisks, evidence, evidenceSource);
    if (live) return live;
    console.warn("[过海关][inspect] LLM 输出不可用，降级到预烘焙 / 规则");
  }

  if (
    sample &&
    req.market === sample.defaultMarket &&
    req.platform === sample.defaultPlatform &&
    normalizeCompareText(text) === normalizeCompareText(sample.text)
  ) {
    return {
      ...sample.bakedReport,
      evidenceSource: "mock",
      engine: "demo",
    };
  }

  return rulesFallback(text, req, ruleRisks, evidence, evidenceSource);
}
