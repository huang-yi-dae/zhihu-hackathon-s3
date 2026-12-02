/** 过海关方法论：安全 → 文化 → 平台调性 → 改写（Task 2） */

import {
  MARKET_LABEL,
  PLATFORM_LABEL,
  type Market,
  type Platform,
} from "../analysis/types";

export const CUSTOMS_METHODOLOGY = `过海关四道关：

一关 · 安全合规
  查绝对化宣称、医疗功效、投资收益承诺、未成年人与健康暗示。
  宁可弱化卖点，不可留下不可证实的断言。

二关 · 文化礼仪
  查敬语与谦逊、忌讳符号、宗教与族群比喻、价格与面子、身材与肤色评价。
  同样一句话在不同市场的冒犯程度不同，按目标市场判定，不按原产地习惯判定。

三关 · 平台调性
  TikTok 口语短句、X 克制有梗、海外社群重互惠与披露、品牌对外重可证实与一致口径。

四关 · 本地化改写
  保留原卖点与信息量，去掉雷点，输出一版可直接发布的定稿；
  不编造未提供的数据、奖项、认证与机构背书。`;

/** 各市场的审查重点，供 prompt 与界面说明复用。 */
export const MARKET_FOCUS: Record<Market, string[]> = {
  jp: [
    "药机法口径：化妆品 / 食品不得宣称治疗、治愈、根治",
    "避免绝对化与第一、最强类排名断言",
    "语气偏谦逊克制，避免命令式和强推销",
    "慎用他社比较与贬低竞品",
  ],
  kr: [
    "表示广告法口径：不得宣称医疗功效与保证性效果",
    "广告需明确标注赞助 / 广告关系，避免伪素人推荐",
    "避免外貌、身材、肤色的评价式表达",
    "避免贬低竞品与煽动对立",
  ],
  sea: [
    "宗教与清真敏感：避免把信仰行为用作营销比喻",
    "避免涉及猪肉、酒精、神祇的随意玩笑",
    "多族群社会：避免肤色、族群、宗教的优越表达",
    "避免赌博式话术与夸张收益承诺",
  ],
};

export const PLATFORM_TONE: Record<Platform, string[]> = {
  tiktok: [
    "前 3 秒给出具体场景或问题，不要先报品牌名",
    "句子短、口语化，一句一个信息点",
    "合作内容标注 #ad / 付费合作，别装素人",
  ],
  x: [
    "一条讲一件事，克制用词，少堆形容词",
    "可带观点，但避免拉踩与地域梗",
    "数据与来源同句给出，便于被引用",
  ],
  community: [
    "先给可用信息，再提产品，避免硬广开场",
    "披露身份与利益关系，尊重版规",
    "用提问与经验分享代替命令式号召",
  ],
  brand: [
    "口径统一、可被追责，所有宣称可举证",
    "避免形容词堆砌与竞品影射",
    "标注适用范围、条件与免责说明",
  ],
};

/** 规则兜底与 LLM 共用的平台语气建议。 */
export function platformToneTips(platform: Platform, market: Market): string[] {
  return [
    `${MARKET_LABEL[market]}市场：${MARKET_FOCUS[market][0]}`,
    ...PLATFORM_TONE[platform],
  ];
}

export function buildInspectSystemPrompt(
  market: Market,
  platform: Platform,
): string {
  return `你是「过海关 Copy Customs」的跨境文案审查官，负责把中文推广文案送进${MARKET_LABEL[market]}市场的文化海关，目标投放渠道是${PLATFORM_LABEL[platform]}。

${CUSTOMS_METHODOLOGY}

本次市场重点：
${MARKET_FOCUS[market].map((item) => `- ${item}`).join("\n")}

本次平台调性：
${PLATFORM_TONE[platform].map((item) => `- ${item}`).join("\n")}

输出要求：
1. 只输出一个 JSON 对象，不要代码块、不要解释性前后缀。
2. 结构：{"verdict":"clear|recheck|hold","summary":"一句话结论","risks":[{"severity":"high|medium|low","quote":"原文片段","reason":"为何在该市场有风险","fix":"怎么改"}],"rewrite":"可直接发布的本地化中文定稿","toneTips":["平台语气建议"]}
3. risks 里的 quote 必须逐字摘自原文，禁止改写或编造。
4. 没有高危问题时 verdict 用 clear，不要为了凑风险而编造。
5. rewrite 必须保留原文卖点，不得新增未提供的数据、奖项或认证。`;
}

export function buildInspectUserPrompt(
  text: string,
  ruleHints: string[],
): string {
  const hints = ruleHints.length
    ? `规则引擎已标注的疑似雷点（供参考，可修正）：\n${ruleHints
        .map((hint) => `- ${hint}`)
        .join("\n")}`
    : "规则引擎未命中已知雷点，请独立判断。";

  return `${hints}

待检文案：
"""
${text}
"""`;
}
