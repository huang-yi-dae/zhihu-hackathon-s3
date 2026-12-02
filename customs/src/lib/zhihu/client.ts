/** 知乎能力：mock / cli 双模。未开启 cli 时返回内置 mock 依据，并如实标注来源。 */

import type { Evidence, Market } from "../analysis/types";
import { MARKET_LABEL } from "../analysis/types";

export interface HotRisk {
  id: string;
  title: string;
  market: Market;
  note: string;
  url: string;
}

const MOCK_EVIDENCE: Record<Market, Evidence[]> = {
  jp: [
    {
      title: "日本药机法：化妆品广告能说和不能说的效果词",
      url: "https://www.zhihu.com/search?q=%E6%97%A5%E6%9C%AC%E8%8D%AF%E6%9C%BA%E6%B3%95%20%E5%B9%BF%E5%91%8A",
      via: "zhihu",
      author: "知乎搜索 · 跨境合规",
    },
    {
      title: "日本暗广告规制（ステマ規制）实施后的标注要求",
      url: "https://www.zhihu.com/search?q=%E6%97%A5%E6%9C%AC%20%E6%9A%97%E5%B9%BF%E5%91%8A%20%E8%A7%84%E5%88%B6",
      via: "web",
    },
    {
      title: "景品表示法对「第一」「最强」类表述的举证要求",
      url: "https://www.zhihu.com/search?q=%E6%99%AF%E5%93%81%E8%A1%A8%E7%A4%BA%E6%B3%95%20%E6%9C%80%E4%B8%8A%E7%BA%A7%E8%A1%A8%E7%8E%B0",
      via: "web",
    },
  ],
  kr: [
    {
      title: "韩国表示广告法：医疗类比与保证性效果的红线",
      url: "https://www.zhihu.com/search?q=%E9%9F%A9%E5%9B%BD%20%E8%A1%A8%E7%A4%BA%E5%B9%BF%E5%91%8A%E6%B3%95",
      via: "zhihu",
      author: "知乎搜索 · 韩国电商",
    },
    {
      title: "「내돈내산」虚假标注被处罚的案例梳理",
      url: "https://www.zhihu.com/search?q=%E9%9F%A9%E5%9B%BD%20%E5%B9%BF%E5%91%8A%20%E6%A0%87%E6%B3%A8%20%E5%A4%84%E7%BD%9A",
      via: "web",
    },
    {
      title: "外貌焦虑营销在韩国的舆论反弹",
      url: "https://www.zhihu.com/search?q=%E9%9F%A9%E5%9B%BD%20%E5%A4%96%E8%B2%8C%E7%84%A6%E8%99%91%20%E8%90%A5%E9%94%80",
      via: "zhihu",
      author: "知乎搜索 · 品牌传播",
    },
  ],
  sea: [
    {
      title: "东南亚 halal 认证与宗教禁忌营销清单",
      url: "https://www.zhihu.com/search?q=%E4%B8%9C%E5%8D%97%E4%BA%9A%20halal%20%E8%90%A5%E9%94%80",
      via: "zhihu",
      author: "知乎搜索 · 东南亚电商",
    },
    {
      title: "美白叙事在东南亚的争议与品牌改名案例",
      url: "https://www.zhihu.com/search?q=%E4%B8%9C%E5%8D%97%E4%BA%9A%20%E7%BE%8E%E7%99%BD%20%E4%BA%89%E8%AE%AE",
      via: "web",
    },
    {
      title: "泰国 / 印尼广告审核中的博彩与王室敏感点",
      url: "https://www.zhihu.com/search?q=%E6%B3%B0%E5%9B%BD%20%E5%B9%BF%E5%91%8A%20%E5%AE%A1%E6%A0%B8",
      via: "zhihu",
      author: "知乎搜索 · 投放合规",
    },
  ],
};

const MOCK_HOT_RISKS: HotRisk[] = [
  {
    id: "hot-jp-stealth",
    title: "日本暗广告规制：未标注的「自来水安利」被点名",
    market: "jp",
    note: "品牌账号与达人合作内容必须显著标注 PR / 广告。",
    url: "https://www.zhihu.com/search?q=%E6%97%A5%E6%9C%AC%20%E6%9A%97%E5%B9%BF%E5%91%8A%20%E8%A7%84%E5%88%B6",
  },
  {
    id: "hot-kr-idol",
    title: "韩国「明星同款」文案被事务所发函",
    market: "kr",
    note: "无授权的艺人关联暗示，属肖像与广告双重风险。",
    url: "https://www.zhihu.com/search?q=%E9%9F%A9%E5%9B%BD%20%E6%98%8E%E6%98%9F%E5%90%8C%E6%AC%BE%20%E8%82%96%E5%83%8F%E6%9D%83",
  },
  {
    id: "hot-sea-halal",
    title: "东南亚上新季：配料与比喻里的清真红线",
    market: "sea",
    note: "涉猪、涉酒的口味词与宗教比喻会直接影响渠道准入。",
    url: "https://www.zhihu.com/search?q=%E4%B8%9C%E5%8D%97%E4%BA%9A%20halal%20%E7%A6%81%E5%BF%8C",
  },
  {
    id: "hot-all-absolute",
    title: "三地通用：绝对化与时间承诺仍是最高频翻车点",
    market: "jp",
    note: "「100%」「七天见效」「零风险」在日韩东南亚都属高危。",
    url: "https://www.zhihu.com/search?q=%E8%B7%A8%E5%A2%83%20%E5%B9%BF%E5%91%8A%20%E7%BB%9D%E5%AF%B9%E5%8C%96%E7%94%A8%E8%AF%AD",
  },
];

export function isZhihuCliEnabled(): boolean {
  return (
    process.env.ZHIHU_CLI_ENABLED?.trim().toLowerCase() === "true" &&
    Boolean(process.env.ZHIHU_CLI_PATH?.trim())
  );
}

/**
 * 依据检索。当前交付波次固定走 mock 数据源：
 * cli 未开启时返回内置依据，界面上以 demo / rules 标注，不会被当作实时结果。
 */
export async function searchEvidence(
  market: Market,
  keywords: string[] = [],
): Promise<Evidence[]> {
  const base = MOCK_EVIDENCE[market] ?? [];
  if (!isZhihuCliEnabled()) {
    console.info(
      `[过海关][zhihu] cli 未开启，返回内置依据 market=${market} hits=${base.length}`,
    );
    return base;
  }
  // cli 模式留作后续扩展：当前不伪造 cli 调用结果。
  console.info(
    `[过海关][zhihu] cli 已配置但本版本未接入，回落内置依据 market=${MARKET_LABEL[market]} kw=${keywords.length}`,
  );
  return base;
}

export async function fetchHotRisks(): Promise<HotRisk[]> {
  return MOCK_HOT_RISKS;
}
