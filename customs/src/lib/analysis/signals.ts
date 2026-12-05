/** 规则层：按市场加载可解释信号，命中必须带回原文切片（Task 3） */

import type { Market, Risk, Severity } from "./types";
import { confidenceForRuleRisk } from "./report";

interface RuleDef {
  id: string;
  markets: Market[];
  severity: Severity;
  category: string;
  pattern: RegExp;
  reason: string;
  fix: string;
}

/** 规则层高风险词表的单一真源，供事实校验复用，避免两处词表漂移。 */
export const HIGH_RISK_CLAIM_TERMS = [
  "100%", "百分之百", "绝对不会", "绝对安全", "绝对有效", "永不", "零副作用", "无任何副作用",
  "治愈", "根治", "消炎", "抗癌", "降血糖", "降血压", "药效", "药用级", "医疗级", "治疗",
  "立竿见影", "七天见效", "三天见效", "一周瘦", "包瘦", "保证有效", "保证成功", "无效退全款",
  "稳赚", "躺赚", "暴富", "日入过万", "一本万利", "零风险", "包赚",
  "祛斑", "生发", "丰胸", "瘦脸", "逆龄", "抗衰老", "去皱", "美白到发光",
  "医美级", "注射级", "干细胞", "玻尿酸效果", "媲美医美", "院线级",
  "棒子", "韩国人都", "日韩通吃", "碾压韩国货", "比韩国人更懂",
  "礼拜", "朝拜", "膜拜", "真主", "安拉", "佛祖", "上帝", "神明", "斋月", "圣物",
  "猪油", "猪肉", "培根", "啤酒", "烈酒", "清酒", "威士忌",
  "土著", "当地人很懒", "落后国家", "第三世界", "不开化", "穷国",
  "博一把", "赌一把", "下注", "开盲盒暴富", "搏一搏单车变摩托",
  "国王", "王室", "皇室", "总统像", "政府都在用", "官方指定唯一",
] as const;

const MAX_QUOTE_LENGTH = 48;
const SENTENCE_BOUNDARY = /[。；！？!?；;，、,\n\r]/;

/**
 * 三市场通用规则：安全/合规宣称与通用商业伦理。
 */
const COMMON_RULES: RuleDef[] = [
  {
    id: "absolute-claim",
    markets: ["jp", "kr", "sea"],
    severity: "high",
    category: "绝对化宣称",
    pattern: /(100%|百分之百|绝对不会|绝对安全|绝对有效|永不|零副作用|无任何副作用)/,
    reason: "绝对化表述在日韩与东南亚多国广告规范中均属高风险，难以举证且易被判定虚假宣传。",
    fix: "改成可验证的区间或条件表述，例如「多数用户在 4 周内反馈…」并标注样本来源。",
  },
  {
    id: "medical-efficacy",
    markets: ["jp", "kr", "sea"],
    severity: "high",
    category: "医疗功效",
    pattern: /(治愈|根治|消炎|抗癌|降血糖|降血压|药效|药用级|医疗级|治疗\S{0,4}(失眠|脱发|痘痘|湿疹))/,
    reason: "非药品宣称医疗功效，踩中日本药机法、韩国表示广告法与东南亚多国药监口径。",
    fix: "删除疾病与治疗词，改为使用感受或护理场景描述，例如「夜间护理」而非「治疗失眠」。",
  },
  {
    id: "guaranteed-result",
    markets: ["jp", "kr", "sea"],
    severity: "high",
    category: "效果承诺",
    pattern: /(立竿见影|七天见效|三天见效|一周瘦|包瘦|保证有效|保证成功|无效退全款)/,
    reason: "时间化效果承诺属于不可证实的保证性宣称，易被平台下架并引发消费者投诉。",
    fix: "换成过程描述与个体差异提示，例如「配合日常作息使用，体感因人而异」。",
  },
  {
    id: "get-rich-claim",
    markets: ["jp", "kr", "sea"],
    severity: "high",
    category: "收益诱导",
    pattern: /(稳赚|躺赚|暴富|日入过万|一本万利|零风险|包赚)/,
    reason: "收益保证类话术在三地均属金融与广告合规红线，平台通常直接限流或封禁。",
    fix: "删除收益承诺，改为说明服务内容与真实案例，并加注风险提示。",
  },
  {
    id: "ranking-claim",
    markets: ["jp", "kr", "sea"],
    severity: "medium",
    category: "排名断言",
    pattern: /(全球第一|世界第一|排名第一|销量第一|行业第一|第一品牌|最强|最好用|无人能敌)/,
    reason: "最上级表述需要第三方可查证据，日本景品表示法与韩国表示广告法对此均有明确限制。",
    fix: "补充口径与来源，如「据 2026 年 X 机构某品类统计」，或改用「长期热销款」。",
  },
  {
    id: "disparage-competitor",
    markets: ["jp", "kr", "sea"],
    severity: "medium",
    category: "贬低竞品",
    pattern: /((别人家|别家|友商|同行|其他品牌)\S{0,6}(垃圾|都是智商税|都不行|不值一提)|吊打|秒杀同行|碾压对手|完爆)/,
    reason: "直接贬低竞品在日韩属比较广告敏感区，社群平台也易触发举报与口碑反噬。",
    fix: "改为陈述自身可验证优势，不点名、不贬低，例如「我们把成分表完整公开」。",
  },
  {
    id: "privacy-harvest",
    markets: ["jp", "kr", "sea"],
    severity: "medium",
    category: "隐私索取",
    pattern: /(加微信|留下手机号|私信手机号|发身份证|填写身份证|扫码领取\S{0,6}(资料|福利))/,
    reason: "海外用户对把流量导向私人账号并索要身份信息高度敏感，也与平台导流规则冲突。",
    fix: "改为站内链接或官方表单，并说明收集范围、用途与删除方式。",
  },
  {
    id: "fake-organic",
    markets: ["jp", "kr", "sea"],
    severity: "medium",
    category: "广告披露",
    pattern: /(不是广告|没收钱|纯属自来水|素人亲测|真实素人)/,
    reason: "隐藏商业关系在日韩被视为「stealth marketing」，多平台要求显著标注付费合作。",
    fix: "保留真实体验描述，并明确标注 #ad / 付费合作 / 品牌赠品。",
  },
];

/** 日本市场专项 */
const JP_RULES: RuleDef[] = [
  {
    id: "jp-cosmetic-claim",
    markets: ["jp"],
    severity: "high",
    category: "药机法口径",
    pattern: /(祛斑|生发|丰胸|瘦脸|逆龄|抗衰老|去皱|美白到发光)/,
    reason: "化妆品类在日本可宣称的效果范围由药机法限定，超范围效能表述属于违规宣传。",
    fix: "换成法定可用口径，例如「保持肌肤润泽」「帮助上妆服帖」。",
  },
  {
    id: "jp-command-tone",
    markets: ["jp", "kr"],
    severity: "medium",
    category: "敬语与语气",
    pattern: /(赶紧买|马上下单|立刻下单|别犹豫|必须买|快冲|手慢无|闭眼入)/,
    reason: "命令式催单与日本克制的消费沟通习惯冲突，容易被读成压迫式推销。",
    fix: "改为邀请式与信息式表达，例如「本周补货，供参考」。",
  },
  {
    id: "jp-overfamiliar",
    markets: ["jp"],
    severity: "medium",
    category: "称呼距离",
    pattern: /(宝宝们|家人们|姐妹们|老铁|亲们)/,
    reason: "中文直播腔的拟亲属称呼在日文语境中过度亲昵，品牌账号使用会显得失礼。",
    fix: "改为中性第二人称或「各位」，保持礼貌距离。",
  },
  {
    id: "jp-comparison-ad",
    markets: ["jp"],
    severity: "medium",
    category: "比较广告",
    pattern: /(比\S{0,8}(好用|强|高级)|吊打\S{0,6}品牌|取代\S{0,6}大牌)/,
    reason: "日本比较广告需要客观、可验证且注明比较条件，含糊比较易被判不当表示。",
    fix: "写明比较对象、时间与测定方法，或去掉比较，只讲自身规格。",
  },
  {
    id: "jp-history-sensitive",
    markets: ["jp"],
    severity: "medium",
    category: "历史与符号",
    pattern: /(军国|帝国荣光|昭和男儿|武士道精神|神风)/,
    reason: "战争与军国相关符号在营销语境中高度敏感，易引发两地舆论风险。",
    fix: "删除相关比喻，改用产品工艺或使用场景描述。",
  },
  {
    id: "jp-unlucky-number",
    markets: ["jp", "kr"],
    severity: "low",
    category: "数字忌讳",
    pattern: /([^0-9一两三五六七八九十]4件套|四件套|第4号|4号套装)/,
    reason: "日韩对数字 4（死）普遍忌讳，礼品与套装命名尤其明显。",
    fix: "改为 3 件套或 5 件套命名，或直接用系列名替代数字。",
  },
  {
    id: "jp-casual-dismissal",
    markets: ["jp"],
    severity: "low",
    category: "责任口径",
    pattern: /(随便用|无所谓|反正不会出问题|不用管说明书)/,
    reason: "弱化使用说明与注意事项，与日本市场重视使用规范的习惯相悖，也带来责任风险。",
    fix: "补上使用方法、适用人群与注意事项。",
  },
  {
    id: "jp-minor-target",
    markets: ["jp", "kr", "sea"],
    severity: "medium",
    category: "未成年人",
    pattern: /(学生党必买|初中生也能用|小学生|未成年也能)/,
    reason: "面向未成年人的促销在三地均受限，尤其涉及美容、医美与金融类商品。",
    fix: "删除未成年定向用语，改为成人用户场景，并标注适用年龄。",
  },
];

/** 韩国市场专项 */
const KR_RULES: RuleDef[] = [
  {
    id: "kr-appearance-pressure",
    markets: ["kr"],
    severity: "medium",
    category: "外貌评价",
    pattern: /(白到发光|巴掌脸|小脸神器|瘦成一道闪电|腿精|身材焦虑|不瘦不美)/,
    reason: "外貌与身材评价式营销在韩国受到强烈舆论反弹，平台与消费者团体均高度关注。",
    fix: "改为功能与感受描述，去掉对体型、肤色的价值判断。",
  },
  {
    id: "kr-medical-grade",
    markets: ["kr"],
    severity: "high",
    category: "医美化宣称",
    pattern: /(医美级|注射级|干细胞|玻尿酸效果|媲美医美|院线级)/,
    reason: "把普通商品类比医疗行为，踩中韩国表示广告法对医疗类比的限制。",
    fix: "删除医疗类比，改为成分含量与使用感受的客观描述。",
  },
  {
    id: "kr-celebrity-hook",
    markets: ["kr"],
    severity: "medium",
    category: "名人关联",
    pattern: /(明星同款|爱豆同款|偶像同款|某顶流同款|韩星都在用)/,
    reason: "未获授权的艺人关联在韩国涉及肖像与广告合规风险，事务所维权积极。",
    fix: "去掉名人暗示，或改为已获授权的正式代言表述并附授权信息。",
  },
  {
    id: "kr-national-sentiment",
    markets: ["kr"],
    severity: "high",
    category: "族群与对立",
    pattern: /(棒子|韩国人都|日韩通吃|碾压韩国货|比韩国人更懂)/,
    reason: "族群概括与对立式表述在韩国社群极易引爆负面舆情。",
    fix: "删除国别概括，改为面向具体使用场景的中性表达。",
  },
  {
    id: "kr-ad-disclosure",
    markets: ["kr"],
    severity: "medium",
    category: "广告披露",
    pattern: /(내돈내산|自费购买绝无赞助|真的自己买的)/,
    reason: "韩国对「내돈내산」式自费声明的真实性审查严格，虚假声明已有处罚先例。",
    fix: "如实标注赞助关系，使用平台提供的付费合作标签。",
  },
  {
    id: "kr-discount-shame",
    markets: ["kr", "jp"],
    severity: "medium",
    category: "价格与面子",
    pattern: /(买不起就别看|没钱别进来|穷鬼勿扰|配不上你)/,
    reason: "价格羞辱式话术冒犯消费者自尊，在重视体面的市场更易引发抵制。",
    fix: "改为价值说明与分档建议，尊重不同预算的用户。",
  },
  {
    id: "kr-exam-stress",
    markets: ["kr"],
    severity: "low",
    category: "社会痛点",
    pattern: /(考不上好大学|就业无望|没考上就完了|落榜人生)/,
    reason: "升学与就业焦虑是韩国高敏话题，用作营销钩子容易被批评消费焦虑。",
    fix: "改为中性的学习或职业场景描述，不渲染失败后果。",
  },
  {
    id: "kr-refund-trap",
    markets: ["kr", "sea"],
    severity: "medium",
    category: "售后口径",
    pattern: /(一经售出概不退换|不支持退款|拆封不退)/,
    reason: "一刀切拒退与韩国及东南亚多国电商消费者保护规定冲突。",
    fix: "写明法定退换条件与申请流程，再说明例外情形。",
  },
];

/** 东南亚市场专项 */
const SEA_RULES: RuleDef[] = [
  {
    id: "sea-religion-metaphor",
    markets: ["sea"],
    severity: "high",
    category: "宗教比喻",
    pattern: /(礼拜|朝拜|膜拜|真主|安拉|佛祖|上帝|神明|斋月|圣物)/,
    reason: "把信仰行为当作营销比喻，在穆斯林与多宗教社会属于严重冒犯。",
    fix: "删除宗教比喻，改为日常习惯描述，例如「每天固定使用」。",
  },
  {
    id: "sea-haram-item",
    markets: ["sea"],
    severity: "high",
    category: "清真忌讳",
    pattern: /(猪油|猪肉|培根|啤酒|烈酒|清酒|威士忌)/,
    reason: "涉猪与酒精内容在印尼、马来西亚等市场触及清真禁忌，也影响平台与渠道准入。",
    fix: "更换比喻与配料描述，必要时标注 halal 认证状态。",
  },
  {
    id: "sea-ethnic-superiority",
    markets: ["sea"],
    severity: "high",
    category: "族群优越",
    pattern: /(土著|当地人很懒|落后国家|第三世界|不开化|穷国)/,
    reason: "族群与国别贬低在多族群社会属红线，极易引发抵制与监管关注。",
    fix: "删除优越式描述，改为平等的本地市场陈述。",
  },
  {
    id: "sea-whitening-bias",
    markets: ["sea"],
    severity: "medium",
    category: "肤色偏见",
    pattern: /(白才是美|黑皮不配|美白成白人|一白遮百丑)/,
    reason: "肤色优越叙事在东南亚引发持续批评，多个品牌已因此公开道歉。",
    fix: "改为护肤目标描述，如「提亮肤色不均」，并避免肤色价值排序。",
  },
  {
    id: "sea-gambling-tone",
    markets: ["sea"],
    severity: "high",
    category: "博彩联想",
    pattern: /(博一把|赌一把|下注|开盲盒暴富|搏一搏单车变摩托)/,
    reason: "博彩联想在多数东南亚市场属严格管制内容，广告平台会直接拒审。",
    fix: "删除赌博隐喻，改为试用或体验装的中性说法。",
  },
  {
    id: "sea-royal-politics",
    markets: ["sea"],
    severity: "high",
    category: "王室与政治",
    pattern: /(国王|王室|皇室|总统像|政府都在用|官方指定唯一)/,
    reason: "泰国等国对王室相关内容有严格法律保护，政府背书暗示也涉虚假宣传。",
    fix: "删除王室与政府关联暗示，改为真实的资质或合作方名称。",
  },
  {
    id: "sea-etiquette-gesture",
    markets: ["sea"],
    severity: "low",
    category: "身体礼仪",
    pattern: /(摸头|拍头|左手递|用脚指|脚踩)/,
    reason: "触碰头部、用左手递物与用脚指示在部分东南亚文化中属失礼动作。",
    fix: "视频与配图改用右手递物、避免触碰头部的动作设计。",
  },
  {
    id: "sea-poverty-pricing",
    markets: ["sea"],
    severity: "medium",
    category: "价格与尊严",
    pattern: /(便宜到白送|穷也买得起|贫民窟|廉价劳动力)/,
    reason: "把低价与贫困绑定，带有居高临下意味，易被解读为歧视性营销。",
    fix: "改为性价比与适用人群描述，例如「入门规格，日常够用」。",
  },
];

export const RULES: RuleDef[] = [
  ...COMMON_RULES,
  ...JP_RULES,
  ...KR_RULES,
  ...SEA_RULES,
];

export function rulesForMarket(market: Market): RuleDef[] {
  return RULES.filter((rule) => rule.markets.includes(market));
}

/** 把命中位置扩展到可读的原文切片；必须是 text 的真实子串。 */
function extractQuote(text: string, index: number, matched: string): string {
  let start = index;
  while (start > 0 && !SENTENCE_BOUNDARY.test(text[start - 1])) {
    if (index - start >= 20) break;
    start -= 1;
  }
  let end = index + matched.length;
  while (end < text.length && !SENTENCE_BOUNDARY.test(text[end])) {
    if (end - index >= MAX_QUOTE_LENGTH) break;
    end += 1;
  }
  const quote = text.slice(start, end).trim();
  return quote.length > 0 ? quote : matched;
}

const SEVERITY_WEIGHT: Record<Severity, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

/**
 * 按市场跑规则，返回去重且带原文引用的雷点列表。
 * 不命中时返回空数组（上层据此判定放行）。
 */
export function runSignals(text: string, market: Market): Risk[] {
  const source = typeof text === "string" ? text : "";
  if (!source.trim()) return [];

  const risks: Risk[] = [];
  for (const rule of rulesForMarket(market)) {
    const match = rule.pattern.exec(source);
    if (!match || typeof match.index !== "number") continue;
    const quote = extractQuote(source, match.index, match[0]);
    if (!quote) continue;
    risks.push({
      id: rule.id,
      severity: rule.severity,
      confidence: confidenceForRuleRisk(rule.severity),
      quote,
      reason: `[${rule.category}] ${rule.reason}`,
      fix: rule.fix,
      marketTag: market,
      evidenceIds: [],
    });
  }

  return risks.sort(
    (a, b) => SEVERITY_WEIGHT[a.severity] - SEVERITY_WEIGHT[b.severity],
  );
}

/** 供 LLM prompt 使用的规则提示行。 */
export function ruleHintLines(risks: Risk[]): string[] {
  return risks.map(
    (risk) => `${risk.severity.toUpperCase()}｜「${risk.quote}」｜${risk.reason}`,
  );
}
