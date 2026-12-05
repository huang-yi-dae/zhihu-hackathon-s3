/** 过海关 · 领域类型（Task 2） */

export type Market = "jp" | "kr" | "sea";
export type Platform = "tiktok" | "x" | "community" | "brand";
export type Verdict = "clear" | "recheck" | "hold";
export type Engine = "live" | "demo" | "rules";
export type Severity = "high" | "medium" | "low";

/** 单条雷点。命中必须带回原文切片 quote，便于人工核对。 */
export interface Risk {
  id: string;
  severity: Severity;
  /** 0–1 的规则/模型置信度，用于人工复核而非替代判断。 */
  confidence: number;
  quote: string;
  reason: string;
  fix: string;
  marketTag: Market;
  /** 关联依据 id；界面据此跳转到报告内的证据锚点。 */
  evidenceIds: string[];
}

export interface Evidence {
  /** 稳定锚点 id：内置为 ev-builtin-*，实时为 ev-live-zhihu-N / ev-live-web-N。 */
  id: string;
  title: string;
  url: string;
  via: "zhihu" | "web";
  author?: string;
}

export interface InspectReport {
  verdict: Verdict;
  summary: string;
  risks: Risk[];
  rewrite: string;
  toneTips: string[];
  evidence: Evidence[];
  engine: Engine;
  /** 0–1 的整体置信度，按雷点严重度加权平均。 */
  confidence: number;
  /** 日本市场可选日文定稿；仅在成功生成并校验后出现。 */
  translation?: string;
  translationLanguage?: "ja";
  /** 依据来源：live=知乎/全网搜索真实返回；partial=部分来源回落到内置示例；mock=全部内置示例。缺省视为演示依据（预烘焙报告）。 */
  evidenceSource?: EvidenceSource;
}

export type EvidenceSource = "live" | "partial" | "mock";

export interface InspectRequest {
  text: string;
  market: Market;
  platform: Platform;
  sampleId?: string;
}

export interface CopySample {
  id: string;
  title: string;
  text: string;
  defaultMarket: Market;
  defaultPlatform: Platform;
  bakedReport: InspectReport;
}

export const MAX_INSPECT_TEXT_LENGTH = 2000;

export const MARKETS: readonly Market[] = ["jp", "kr", "sea"] as const;
export const PLATFORMS: readonly Platform[] = [
  "tiktok",
  "x",
  "community",
  "brand",
] as const;

export const VERDICT_LABEL: Record<Verdict, string> = {
  clear: "放行",
  recheck: "补检",
  hold: "扣关",
};

export const VERDICT_NOTE: Record<Verdict, string> = {
  clear: "未发现高危雷点，可按平台习惯发布",
  recheck: "存在中风险表达，按改写调整后再发",
  hold: "含高危表达，原文禁止直接发布",
};

export const MARKET_LABEL: Record<Market, string> = {
  jp: "日本",
  kr: "韩国",
  sea: "东南亚",
};

export const PLATFORM_LABEL: Record<Platform, string> = {
  tiktok: "TikTok",
  x: "X",
  community: "海外社群",
  brand: "品牌对外",
};

export const SEVERITY_LABEL: Record<Severity, string> = {
  high: "高危",
  medium: "中风险",
  low: "提示",
};

export const ENGINE_LABEL: Record<Engine, string> = {
  live: "实时审校",
  demo: "演示报告",
  rules: "规则判定",
};

export const JAPAN_FIRST_NOTICE = "本版优先打磨日本 × TikTok；韩国 / 东南亚仍可完整体验。";

/** 面向用户的解释；不暴露 key / 模型等实现细节。 */
export const ENGINE_NOTE: Record<Engine, string> = {
  live: "由大模型实时审校生成，同一文案多次结果可能略有差异。",
  demo: "这是该样本的预置演示报告，不是实时生成。",
  rules: "未接通实时审校，由内置规则逐条判定。",
};

export function isMarket(value: unknown): value is Market {
  return typeof value === "string" && (MARKETS as readonly string[]).includes(value);
}

export function isPlatform(value: unknown): value is Platform {
  return (
    typeof value === "string" && (PLATFORMS as readonly string[]).includes(value)
  );
}
