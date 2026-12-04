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
import type {
  Evidence,
  EvidenceSource,
  InspectReport,
  InspectRequest,
  Risk,
  Severity,
  Verdict,
} from "./types";

const SEVERITIES: Severity[] = ["high", "medium", "low"];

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
  const verdict = verdictFromRisks(risks);
  return {
    verdict,
    summary: summaryFromRisks(risks, verdict),
    risks,
    rewrite: rulesRewrite(text, risks),
    toneTips: platformToneTips(req.platform, req.market),
    evidence,
    evidenceSource,
    engine: "rules",
  };
}

interface LlmShape {
  verdict?: string;
  summary?: string;
  risks?: Array<{
    severity?: string;
    quote?: string;
    reason?: string;
    fix?: string;
  }>;
  rewrite?: string;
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
  if (!rewrite) return null;

  const llmRisks: Risk[] = [];
  if (Array.isArray(parsed.risks)) {
    for (const [index, item] of parsed.risks.entries()) {
      const quote = typeof item?.quote === "string" ? item.quote.trim() : "";
      if (!quote || !text.includes(quote)) continue;
      const severity = SEVERITIES.includes(item?.severity as Severity)
        ? (item!.severity as Severity)
        : "medium";
      llmRisks.push({
        id: `llm-${index + 1}`,
        severity,
        quote,
        reason: (item?.reason ?? "LLM 标注的风险点").trim(),
        fix: (item?.fix ?? "按目标市场习惯改写该表述").trim(),
        marketTag: req.market,
      });
    }
  }

  // 规则命中的高危雷点必须保留，避免 LLM 漏判放行。
  const merged = [...llmRisks];
  for (const ruleRisk of ruleRisks) {
    if (!merged.some((risk) => risk.quote === ruleRisk.quote)) {
      merged.push(ruleRisk);
    }
  }
  merged.sort(
    (a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity),
  );

  const declared = parsed.verdict;
  const computed = verdictFromRisks(merged);
  const verdict: Verdict =
    declared === "hold" || declared === "recheck" || declared === "clear"
      ? // 规则层发现高危时不允许被降级为放行
        computed === "hold"
        ? "hold"
        : declared
      : computed;

  const toneTips = Array.isArray(parsed.toneTips)
    ? parsed.toneTips
        .filter((tip): tip is string => typeof tip === "string" && tip.trim().length > 0)
        .map((tip) => tip.trim())
    : [];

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
    ruleRisks.map((risk) => risk.reason),
  );

  const raw = await llmChat([
    { role: "system", content: buildInspectSystemPrompt(req.market, req.platform) },
    { role: "user", content: buildInspectUserPrompt(text, ruleHintLines(ruleRisks)) },
  ]);

  if (raw) {
    const live = parseLlmReport(raw, text, req, ruleRisks, evidence, evidenceSource);
    if (live) return live;
    console.warn("[过海关][inspect] LLM 输出不可用，降级到预烘焙 / 规则");
  }

  if (
    sample &&
    req.market === sample.defaultMarket &&
    req.platform === sample.defaultPlatform
  ) {
    return {
      ...sample.bakedReport,
      evidence: evidence.length ? evidence : sample.bakedReport.evidence,
      evidenceSource: evidence.length ? evidenceSource : "mock",
      engine: "demo",
    };
  }

  return rulesFallback(text, req, ruleRisks, evidence, evidenceSource);
}
