/** 文案事实校验：只放行原文已提供的事实，缺失信息必须使用待补充占位。 */

import { HIGH_RISK_CLAIM_TERMS } from "./signals";

export function normalizeCompareText(value: string): string {
  return value.trim();
}

type Polarity = "positive" | "negative";

interface FactConceptPattern {
  concept: string;
  pattern: RegExp;
}

interface FactOccurrence {
  kind: "concept" | "number";
  concept: string;
  label: string;
  polarity: Polarity;
  start: number;
  end: number;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const CLAIM_TERMS = [...new Set([
  ...HIGH_RISK_CLAIM_TERMS,
  "疗效", "药用", "美白", "全球第一", "世界第一", "排名第一", "销量第一", "行业第一",
  "第一品牌", "第一", "最强", "最好用", "无人能敌", "7天见效", "3天见效", "1周瘦",
])].sort((left, right) => right.length - left.length);
const CLAIM_PATTERN = new RegExp(CLAIM_TERMS.map(escapeRegExp).join("|"), "gi");

const INGREDIENT_GENERIC_CONCEPT = "ingredient:成分";
const FACT_CONCEPT_PATTERNS: FactConceptPattern[] = [
  {
    concept: "certification:pse",
    pattern: /(?<![a-z])pse(?![a-z])/gi,
  },
  {
    concept: "certification:ce",
    pattern: /(?<![a-z])ce(?![a-z])/gi,
  },
  {
    concept: "certification:fda",
    pattern: /(?<![a-z])fda(?![a-z])/gi,
  },
  {
    concept: "certification:halal",
    pattern: /(?<![a-z])halal(?![a-z])/gi,
  },
  {
    concept: "certification:generic",
    pattern: /认证|证书|资质|授权/gi,
  },
  {
    concept: "testing:clinical",
    pattern: /临床/gi,
  },
  {
    concept: "testing:test",
    pattern: /测试/gi,
  },
  {
    concept: "testing:measured",
    pattern: /实测/gi,
  },
  {
    concept: "testing:detection",
    pattern: /检测/gi,
  },
  {
    concept: "testing:report",
    pattern: /报告/gi,
  },
  {
    concept: "testing:experiment",
    pattern: /实验/gi,
  },
  {
    concept: "testing:proof",
    pattern: /证明/gi,
  },
  {
    concept: "inventory:availability",
    pattern: /无库存|没有库存|没货|无货|缺货|售完|售罄|下架|未发售|延期发售|现货|有货|有库存|有售|库存/gi,
  },
  {
    concept: "inventory:restock",
    pattern: /补货/gi,
  },
  {
    concept: "inventory:limited",
    pattern: /数量有限|限量|限定/gi,
  },
  {
    concept: "inventory:launch",
    pattern: /延期发售|即将发售|正式发售|发售/gi,
  },
  {
    concept: "disclosure:advertising",
    pattern: /不是广告|并非广告|无赞助|没收钱|纯属自来水|素人亲测|真实素人|自己买的|自费|#pr\b|#ad\b|(?<![a-z])pr(?![a-z])|付费合作|品牌赠品|广告合作|赞助|广告/gi,
  },
  {
    concept: "ingredient:niacinamide",
    pattern: /烟酰胺/gi,
  },
  {
    concept: "ingredient:ceramide",
    pattern: /神经酰胺/gi,
  },
  {
    concept: "ingredient:panthenol",
    pattern: /泛醇/gi,
  },
  {
    concept: "ingredient:amino-acid",
    pattern: /氨基酸/gi,
  },
  {
    concept: "ingredient:glycerin",
    pattern: /甘油/gi,
  },
  {
    concept: "ingredient:coconut-water",
    pattern: /椰子水/gi,
  },
  {
    concept: "ingredient:yeast",
    pattern: /酵母/gi,
  },
  {
    concept: "ingredient:alcohol",
    pattern: /酒精/gi,
  },
  {
    concept: "ingredient:porcine",
    pattern: /猪源/gi,
  },
  {
    concept: "ingredient:animal-derived",
    pattern: /动物源/gi,
  },
  {
    concept: "ingredient:salicylic-acid",
    pattern: /水杨酸/gi,
  },
  {
    concept: "ingredient:retinol",
    pattern: /视黄醇/gi,
  },
  {
    concept: "ingredient:collagen",
    pattern: /胶原蛋白/gi,
  },
  {
    concept: "ingredient:squalane",
    pattern: /角鲨烷/gi,
  },
  {
    concept: "ingredient:hyaluronic-acid",
    pattern: /透明质酸/gi,
  },
  {
    concept: "ingredient:hyaluronic-acid",
    pattern: /玻尿酸/gi,
  },
  {
    concept: "ingredient:vitamin-c",
    pattern: /维生素c|维c/gi,
  },
  {
    concept: "ingredient:centella",
    pattern: /积雪草/gi,
  },
  {
    concept: "ingredient:keratin",
    pattern: /角蛋白/gi,
  },
  {
    concept: INGREDIENT_GENERIC_CONCEPT,
    pattern: /成分/gi,
  },
  {
    concept: "gift",
    pattern: /买一赠一|赠品|赠|免费|福利|小样|试用装|礼盒/gi,
  },
  {
    concept: "award",
    pattern: /奖项|获奖|冠军|推荐机构/gi,
  },
  {
    concept: "claim",
    pattern: CLAIM_PATTERN,
  },
];

const NUMBER_UNIT = "%|毫升|ml|mAh|元|块|件套|件|套|岁|天|日|周|月|年|小时|分钟|秒|次|倍|折|人|位|包|片|滴|泵|g|kg|w";
const NUMBER_PATTERN = new RegExp(`[+-]?\\d+(?:\\.\\d+)?\\s*(?:${NUMBER_UNIT})?`, "gi");
const CHINESE_NUMBER_PATTERN = new RegExp(
  `百分之[零〇一二三四五六七八九十百千万亿两]+(?:\\s*(?:${NUMBER_UNIT}))?|[零〇一二三四五六七八九十百千万亿两半]+(?:\\s*(?:${NUMBER_UNIT}))|[零〇一二三四五六七八九十百千万亿两半]+(?![\\u3400-\\u9fff])`,
  "g",
);
const CHINESE_DIGITS: Record<string, number> = {
  零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4,
  五: 5, 六: 6, 七: 7, 八: 8, 九: 9,
};

function parseChineseNumber(value: string): number {
  if (value === "半") return 0.5;
  if (value.startsWith("百分之")) return parseChineseNumber(value.slice(3));
  if (/^[零〇一二三四五六七八九两]+$/.test(value)) {
    return Number([...value].map((char) => CHINESE_DIGITS[char]).join(""));
  }

  let total = 0;
  let section = 0;
  let digit = 0;
  for (const char of value) {
    if (char in CHINESE_DIGITS) {
      digit = CHINESE_DIGITS[char];
      continue;
    }
    const unit = char === "十" ? 10 : char === "百" ? 100 : char === "千" ? 1000 : 0;
    if (unit) {
      section += (digit || 1) * unit;
      digit = 0;
      continue;
    }
    if (char === "万" || char === "亿") {
      const multiplier = char === "万" ? 10000 : 100000000;
      total += (section + digit || 1) * multiplier;
      section = 0;
      digit = 0;
    }
  }
  return total + section + digit;
}

function canonicalNumberFact(fact: string): string {
  const match = fact.match(/^([+-]?\d+(?:\.\d+)?|百分之[零〇一二三四五六七八九十百千万亿两]+|[零〇一二三四五六七八九十百千万亿两半]+)(.*)$/i);
  if (!match) return fact;
  const [, numeric, rawUnit] = match;
  const isArabic = /^[+-]?\d/.test(numeric);
  const sign = numeric.startsWith("-") ? "-" : numeric.startsWith("+") ? "+" : "";
  const value = isArabic ? numeric.replace(/^[+-]/, "") : String(parseChineseNumber(numeric));
  const number = isArabic ? Number(value).toString() : value;
  const normalizedUnit = rawUnit || (numeric.startsWith("百分之") ? "%" : "");
  const unit = normalizedUnit.toLowerCase()
    .replace(/^毫升$/, "ml")
    .replace(/^日$/, "天");
  return `${sign}${number}${unit}`;
}

/** 仅统一书写形式；数字事实在抽取时再按数值和单位归一化。 */
function normalizeFactSource(value: string): string {
  return value.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
}

/** 概念键与兼容窗口共用的书写规范化。 */
function normalizeFactText(value: string): string {
  return normalizeFactSource(value)
    .replace(NUMBER_PATTERN, (fact) => canonicalNumberFact(fact))
    .replace(CHINESE_NUMBER_PATTERN, (fact) => canonicalNumberFact(fact));
}

const FACT_BOUNDARY = /[，。；！？!?；;、,\n\r]/;
const CONTRASTIVE_BOUNDARY = /但(?:是)?|然而|可是|不过|而(?:是)?/g;
const COORDINATING_CONJUNCTION = /[与和及或、]/;
const INTRINSIC_NEGATIVE_FACT = /^(?:无库存|没有库存|没货|无货|缺货|售完|售罄|下架|未发售|延期发售|不是广告|并非广告|无赞助|没收钱|纯属自来水|素人亲测|真实素人|自己买的|自费)$/;
const NEGATION_CONTEXT_PREFIX = /(?:失败|没过|不含|没有|否认|不是|避免|禁止|无货|缺货|售罄|未|不(?!仅)|没|无|無|非|零)[^，。；！？!?；;、,\n\r]{0,6}$/;
const NEGATION_CONTEXT_SUFFIX = /^[^，。；！？!?；;、,\n\r]{0,6}(?:失败|没过|不含|没有|否认|不是|避免|禁止|无货|缺货|售罄|未|不(?!仅)|没|无|無|非)/;
const ZERO_CONTEXT_PREFIX = /(?:^|[^0-9])0(?:\.0+)?%?$/;
const ZERO_CONTEXT_SUFFIX = /^(?:为|等于|[:：=])?(?:0(?:\.0+)?|零|〇)(?:%|％)?(?![0-9])/;

function conceptCategory(concept: string): string {
  return concept.split(":")[0];
}

function clauseStartBefore(source: string, start: number): number {
  for (let index = start - 1; index >= 0; index -= 1) {
    if (FACT_BOUNDARY.test(source[index])) return index + 1;
  }
  return 0;
}

function clauseEndAfter(source: string, end: number): number {
  for (let index = end; index < source.length; index += 1) {
    if (FACT_BOUNDARY.test(source[index])) return index;
  }
  return source.length;
}

function previousConcept(occurrences: FactOccurrence[], target: FactOccurrence): FactOccurrence | undefined {
  return occurrences
    .filter((occurrence) => occurrence !== target && occurrence.end <= target.start)
    .sort((left, right) => right.start - left.start)[0];
}

function nextConcept(occurrences: FactOccurrence[], target: FactOccurrence): FactOccurrence | undefined {
  return occurrences
    .filter((occurrence) => occurrence !== target && occurrence.start >= target.end)
    .sort((left, right) => left.start - right.start)[0];
}

function canSharePolarity(current: FactOccurrence, neighbor: FactOccurrence, between: string): boolean {
  if (conceptCategory(current.concept) !== conceptCategory(neighbor.concept)) return false;
  return conceptCategory(current.concept) === "certification"
    || current.concept === INGREDIENT_GENERIC_CONCEPT
    || neighbor.concept === INGREDIENT_GENERIC_CONCEPT
    || COORDINATING_CONJUNCTION.test(between);
}

function polarityBefore(source: string, target: FactOccurrence, occurrences: FactOccurrence[]): string {
  const clauseStart = clauseStartBefore(source, target.start);
  const clause = source.slice(clauseStart, target.start);
  const contrasts = [...clause.matchAll(CONTRASTIVE_BOUNDARY)];
  const lastContrast = contrasts.at(-1);
  let contextStart = clauseStart + (lastContrast ? (lastContrast.index ?? 0) + lastContrast[0].length : 0);

  const previous = previousConcept(occurrences, target);
  if (previous && previous.end > contextStart) {
    const between = source.slice(previous.end, target.start);
    if (!canSharePolarity(target, previous, between)) contextStart = Math.max(contextStart, previous.end);
  }
  return source.slice(contextStart, target.start);
}

function polarityAfter(source: string, target: FactOccurrence, occurrences: FactOccurrence[]): string {
  const clauseEnd = clauseEndAfter(source, target.end);
  const clause = source.slice(target.end, clauseEnd);
  const contrast = [...clause.matchAll(CONTRASTIVE_BOUNDARY)][0];
  const contextEnd = contrast ? target.end + (contrast.index ?? 0) : clauseEnd;

  const next = nextConcept(occurrences, target);
  if (next && next.start < contextEnd) {
    const between = source.slice(target.end, next.start);
    if (!canSharePolarity(target, next, between)) return "";
  }
  return source.slice(target.end, contextEnd);
}

function polarityForOccurrence(
  source: string,
  target: FactOccurrence,
  occurrences: FactOccurrence[],
): Polarity {
  if (INTRINSIC_NEGATIVE_FACT.test(target.label)) return "negative";
  const before = polarityBefore(source, target, occurrences);
  const after = polarityAfter(source, target, occurrences);
  return NEGATION_CONTEXT_PREFIX.test(before)
    || NEGATION_CONTEXT_SUFFIX.test(after)
    || ZERO_CONTEXT_PREFIX.test(before)
    || ZERO_CONTEXT_SUFFIX.test(after)
    ? "negative"
    : "positive";
}

function conceptKey(baseConcept: string, label: string): string {
  return baseConcept === "claim" ? `claim:${normalizeFactText(label)}` : baseConcept;
}

function extractConceptOccurrences(source: string): FactOccurrence[] {
  const occurrences: FactOccurrence[] = [];
  for (const { concept, pattern } of FACT_CONCEPT_PATTERNS) {
    for (const match of source.matchAll(pattern)) {
      if (!match[0]) continue;
      const start = match.index ?? 0;
      occurrences.push({
        kind: "concept",
        concept: conceptKey(concept, match[0]),
        label: match[0],
        polarity: "positive",
        start,
        end: start + match[0].length,
      });
    }
  }
  for (const occurrence of occurrences) {
    occurrence.polarity = polarityForOccurrence(source, occurrence, occurrences);
  }
  return occurrences;
}

function extractNumberOccurrences(source: string): FactOccurrence[] {
  const occurrences: FactOccurrence[] = [];
  for (const pattern of [NUMBER_PATTERN, CHINESE_NUMBER_PATTERN]) {
    for (const match of source.matchAll(pattern)) {
      if (!match[0]) continue;
      const canonical = canonicalNumberFact(match[0]);
      const start = match.index ?? 0;
      occurrences.push({
        kind: "number",
        concept: `number:${canonical}`,
        label: canonical,
        polarity: "positive",
        start,
        end: start + match[0].length,
      });
    }
  }
  return occurrences;
}

function extractFactOccurrences(source: string): FactOccurrence[] {
  return [...extractConceptOccurrences(source), ...extractNumberOccurrences(source)];
}

function indexOccurrences(occurrences: FactOccurrence[]): Map<string, FactOccurrence[]> {
  const indexed = new Map<string, FactOccurrence[]>();
  for (const occurrence of occurrences) {
    const existing = indexed.get(occurrence.concept);
    if (existing) existing.push(occurrence);
    else indexed.set(occurrence.concept, [occurrence]);
  }
  return indexed;
}

function hasMatchingPolarity(
  indexed: Map<string, FactOccurrence[]>,
  concept: string,
  polarity: Polarity,
): boolean {
  return indexed.get(concept)?.some((occurrence) => occurrence.polarity === polarity) ?? false;
}

/** “神经酰胺成分”由具体成分支持；“产品成分”这类无具体指向的表述仍须原文另有依据。 */
function hasAdjacentIngredientSupport(
  rewriteOccurrences: FactOccurrence[],
  target: FactOccurrence,
  originalIndex: Map<string, FactOccurrence[]>,
): boolean {
  return rewriteOccurrences.some((occurrence) => occurrence.kind === "concept"
    && occurrence.concept.startsWith("ingredient:")
    && occurrence.concept !== INGREDIENT_GENERIC_CONCEPT
    && occurrence.polarity === target.polarity
    && occurrence.start <= target.end + 6
    && occurrence.end >= target.start - 6
    && hasMatchingPolarity(originalIndex, occurrence.concept, occurrence.polarity));
}

/**
 * 返回改写中原文无法支持的事实片段；空数组表示通过。
 * 每个敏感概念比较概念键与极性，同概念同极性不限制语序；数字按数值和单位精确比较。
 */
export function findUnsupportedFacts(original: string, rewrite: string): string[] {
  const originalOccurrences = extractFactOccurrences(normalizeFactSource(original));
  const rewriteWithoutPlaceholders = rewrite.replace(/\[待补[充補][：:][^\]]*\]/g, "");
  const rewriteOccurrences = extractFactOccurrences(normalizeFactSource(rewriteWithoutPlaceholders));
  const originalIndex = indexOccurrences(originalOccurrences);
  const unsupported = new Set<string>();

  for (const occurrence of rewriteOccurrences) {
    const originalMatches = originalIndex.get(occurrence.concept);
    if (!originalMatches?.length) {
      if (occurrence.kind === "concept"
        && occurrence.concept === INGREDIENT_GENERIC_CONCEPT
        && hasAdjacentIngredientSupport(rewriteOccurrences, occurrence, originalIndex)) {
        continue;
      }
      unsupported.add(occurrence.label);
      continue;
    }
    if (occurrence.kind === "concept"
      && !originalMatches.some((candidate) => candidate.polarity === occurrence.polarity)) {
      unsupported.add(occurrence.label);
    }
  }

  return [...unsupported];
}

const JAPANESE_NEGATIVE_PATTERN = /ていません|はありません|ではありません|失敗|ゼロ|切れ|未|無|なし|ない/g;

interface JapaneseFactMapping {
  pattern: RegExp;
  concept: string;
}

/** 日文敏感词先映射为中文概念；是否放行只取决于中文 rewrite。 */
const JAPANESE_FACT_MAPPINGS: JapaneseFactMapping[] = [
  { pattern: /アルコールフリー|ノンアルコール/g, concept: "不含酒精" },
  { pattern: /アルコール配合/g, concept: "含酒精" },
  { pattern: /アルコール/g, concept: "酒精" },
  { pattern: /神経酰胺/g, concept: "神经酰胺" },
  { pattern: /グリセリン/g, concept: "甘油" },
  { pattern: /スクワラン/g, concept: "角鲨烷" },
  { pattern: /ヒアルルオン酸/g, concept: "透明质酸" },
  { pattern: /ナイアシンアミド/g, concept: "烟酰胺" },
  { pattern: /ビタミンC/g, concept: "维生素C" },
  { pattern: /在庫あり/g, concept: "有货" },
  { pattern: /在庫なし/g, concept: "无库存" },
  { pattern: /在庫/g, concept: "库存" },
  { pattern: /入荷待ち/g, concept: "补货" },
  { pattern: /入荷/g, concept: "有货" },
  { pattern: /(?<![A-Za-z])PSE(?![A-Za-z])/g, concept: "PSE" },
  { pattern: /(?<![A-Za-z])CE(?![A-Za-z])/g, concept: "CE" },
  { pattern: /(?<![A-Za-z])FDA(?![A-Za-z])/g, concept: "FDA" },
  { pattern: /(?<![A-Za-z])halal(?![A-Za-z])/gi, concept: "halal" },
  { pattern: /認証済み|認証取得/g, concept: "通过认证" },
  { pattern: /認証/g, concept: "认证" },
  { pattern: /臨床試験/g, concept: "临床测试" },
  { pattern: /臨床/g, concept: "临床" },
  { pattern: /試験/g, concept: "测试" },
  { pattern: /ギフト|プレゼント/g, concept: "赠品" },
  { pattern: /広告ではありません|無広告/g, concept: "不是广告" },
  { pattern: /広告/g, concept: "广告" },
  { pattern: /#PR\b/g, concept: "#PR" },
  { pattern: /(?<![A-Za-z#])PR(?![A-Za-z])/g, concept: "广告" },
  { pattern: /タイアップ/g, concept: "付费合作" },
  { pattern: /無報酬/g, concept: "无赞助" },
  { pattern: /自費/g, concept: "自费" },
  { pattern: /配合|成分/g, concept: "成分" },
  { pattern: /医療級/g, concept: "医疗级" },
  { pattern: /薬用/g, concept: "药用" },
  { pattern: /治癒/g, concept: "治愈" },
  { pattern: /治療/g, concept: "治疗" },
  { pattern: /最強/g, concept: "最强" },
  { pattern: /第一位/g, concept: "第一" },
  { pattern: /ノーリスク/g, concept: "零风险" },
];

const JAPANESE_NUMBER_PATTERN = /([+-]?\d+(?:\.\d+)?)\s*(週間|週|か月|ヶ月|時間|分|秒|回|人|個|本|枚|セット|日|円)/g;
const JAPANESE_NUMBER_UNITS: Record<string, string> = {
  週間: "周", 週: "周", か月: "月", ヶ月: "月", 時間: "小时",
  分: "分钟", 秒: "秒", 回: "次", 人: "人", 個: "件", 本: "件",
  枚: "件", セット: "套", 日: "天", 円: "元",
};

const NEGATIVE_ALCOHOL = /不含酒精|未添加酒精|酒精未添加|无酒精|零酒精|0(?:\.0+)?%?酒精|酒精(?:为|等于)?0(?:\.0+)?|酒精(?:为|等于)?零/;
const NEGATIVE_INVENTORY = /无库存|没有库存|没货|无货|缺货|售完|售罄|下架|未发售|延期发售|零库存|库存(?:为|等于)?0(?:\.0+)?|库存(?:为|等于)?零/;
const NEGATIVE_CERTIFICATION = /未通过|未获得|未取得|未认证|未经|没有认证|无认证|认证(?:未通过|失败|没过|不通过)/;
const NEGATIVE_DISCLOSURE = /不是广告|并非广告|无赞助|没收钱|自费|自己买的|纯属自来水|素人亲测|真实素人/;
const POSITIVE_DISCLOSURE = /#pr|#ad|付费合作|品牌赠品|广告合作|赞助|广告/;

function supportsJapaneseConcept(rewrite: string, normalizedRewrite: string, concept: string): boolean {
  if (concept === "#PR") return rewrite.includes("#PR");

  if (concept === "有货" || concept === "库存") {
    return /现货|有货|有库存|有售|库存/.test(normalizedRewrite) && !NEGATIVE_INVENTORY.test(normalizedRewrite);
  }
  if (concept === "无库存") return NEGATIVE_INVENTORY.test(normalizedRewrite);
  if (concept === "含酒精") {
    return !NEGATIVE_ALCOHOL.test(normalizedRewrite)
      && (/含酒精/.test(normalizedRewrite) || normalizedRewrite.includes("酒精"));
  }
  if (concept === "不含酒精") return NEGATIVE_ALCOHOL.test(normalizedRewrite);
  if (concept === "酒精") return normalizedRewrite.includes("酒精");

  if (concept === "通过认证" || concept === "认证") {
    return /认证|证书|资质|授权/.test(normalizedRewrite) && !NEGATIVE_CERTIFICATION.test(normalizedRewrite);
  }
  if (["PSE", "CE", "FDA", "halal"].includes(concept)) {
    return normalizedRewrite.includes(concept.toLowerCase()) && !NEGATIVE_CERTIFICATION.test(normalizedRewrite);
  }

  if (concept === "广告") {
    return POSITIVE_DISCLOSURE.test(normalizedRewrite) && !NEGATIVE_DISCLOSURE.test(normalizedRewrite);
  }
  if (concept === "不是广告" || concept === "无赞助" || concept === "自费") {
    return NEGATIVE_DISCLOSURE.test(normalizedRewrite);
  }

  if (concept === "成分") {
    return normalizedRewrite.includes("成分")
      || extractConceptOccurrences(normalizedRewrite).some((fact) => fact.concept.startsWith("ingredient:") && fact.concept !== INGREDIENT_GENERIC_CONCEPT);
  }

  return normalizedRewrite.includes(normalizeFactText(concept));
}

/** 将日文敏感词映射回中文事实，并与中文 rewrite 对照。 */
export function findUnsupportedTranslationFacts(
  _original: string,
  rewrite: string,
  translation: string,
): string[] {
  const normalizedTranslation = translation.normalize("NFKC");
  const negative = normalizedTranslation.match(JAPANESE_NEGATIVE_PATTERN);
  if (negative) return [negative[0]];

  const normalizedRewrite = normalizeFactSource(rewrite);
  const rewriteNumberFacts = new Set(extractNumberOccurrences(normalizedRewrite).map((fact) => fact.concept));
  const unsupported = new Set<string>();

  for (const { pattern, concept } of JAPANESE_FACT_MAPPINGS) {
    for (const match of normalizedTranslation.matchAll(pattern)) {
      if (!supportsJapaneseConcept(rewrite, normalizedRewrite, concept)) {
        unsupported.add(match[0]);
      }
    }
  }

  const mappedNumbers = normalizedTranslation.replace(
    JAPANESE_NUMBER_PATTERN,
    (_match, number: string, unit: string) => `${number}${JAPANESE_NUMBER_UNITS[unit] ?? unit}`,
  );
  for (const match of extractNumberOccurrences(mappedNumbers)) {
    if (!rewriteNumberFacts.has(match.concept)) unsupported.add(match.label);
  }

  return [...unsupported];
}
