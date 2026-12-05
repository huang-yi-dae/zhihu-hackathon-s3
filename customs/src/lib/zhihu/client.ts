/** 知乎开放平台搜索：有 Access Secret 时返回真实依据，失败或无密钥时降级内置 mock。 */

import type { Evidence, EvidenceSource, Market } from "../analysis/types";
import { MARKET_LABEL } from "../analysis/types";

export interface HotRisk {
  id: string;
  title: string;
  /** "all" 表示三地通用，界面显示「三地通用」而不是错误地归到某个市场。 */
  market: Market | "all";
  /** 风险类别短标签，直接给用户看（替代无意义的统一「需复核」）。 */
  tag: string;
  note: string;
  url: string;
}

const MOCK_EVIDENCE: Record<Market, Evidence[]> = {
  jp: [
    {
      id: "ev-builtin-jp-yakkiho",
      title: "日本药机法：化妆品广告能说和不能说的效果词",
      url: "https://www.zhihu.com/search?q=%E6%97%A5%E6%9C%AC%E8%8D%AF%E6%9C%BA%E6%B3%95%20%E5%B9%BF%E5%91%8A",
      via: "zhihu",
      author: "知乎搜索 · 跨境合规",
    },
    {
      id: "ev-builtin-jp-stealth",
      title: "日本暗广告规制（ステマ規制）实施后的标注要求",
      url: "https://www.zhihu.com/search?q=%E6%97%A5%E6%9C%AC%20%E6%9A%97%E5%B9%BF%E5%91%8A%20%E8%A7%84%E5%88%B6",
      via: "web",
    },
    {
      id: "ev-builtin-jp-ranking",
      title: "景品表示法对「第一」「最强」类表述的举证要求",
      url: "https://www.zhihu.com/search?q=%E6%99%AF%E5%93%81%E8%A1%A8%E7%A4%BA%E6%B3%95%20%E6%9C%80%E4%B8%8A%E7%BA%A7%E8%A1%A8%E7%8E%B0",
      via: "web",
    },
  ],
  kr: [
    {
      id: "ev-builtin-kr-ad",
      title: "韩国表示广告法：医疗类比与保证性效果的红线",
      url: "https://www.zhihu.com/search?q=%E9%9F%A9%E5%9B%BD%20%E8%A1%A8%E7%A4%BA%E5%B9%BF%E5%91%8A%E6%B3%95",
      via: "zhihu",
      author: "知乎搜索 · 韩国电商",
    },
    {
      id: "ev-builtin-kr-organic",
      title: "「내돈내산」虚假标注被处罚的案例梳理",
      url: "https://www.zhihu.com/search?q=%E9%9F%A9%E5%9B%BD%20%E5%B9%BF%E5%91%8A%20%E6%A0%87%E6%B3%A8%20%E5%A4%84%E7%BD%9A",
      via: "web",
    },
    {
      id: "ev-builtin-kr-body",
      title: "外貌焦虑营销在韩国的舆论反弹",
      url: "https://www.zhihu.com/search?q=%E9%9F%A9%E5%9B%BD%20%E5%A4%96%E8%B2%8C%E7%84%A6%E8%99%91%20%E8%90%A5%E9%94%80",
      via: "zhihu",
      author: "知乎搜索 · 品牌传播",
    },
  ],
  sea: [
    {
      id: "ev-builtin-sea-halal",
      title: "东南亚 halal 认证与宗教禁忌营销清单",
      url: "https://www.zhihu.com/search?q=%E4%B8%9C%E5%8D%97%E4%BA%9A%20halal%20%E8%90%A5%E9%94%80",
      via: "zhihu",
      author: "知乎搜索 · 东南亚电商",
    },
    {
      id: "ev-builtin-sea-skin",
      title: "美白叙事在东南亚的争议与品牌改名案例",
      url: "https://www.zhihu.com/search?q=%E4%B8%9C%E5%8D%97%E4%BA%9A%20%E7%BE%8E%E7%99%BD%20%E4%BA%89%E8%AE%AE",
      via: "web",
    },
    {
      id: "ev-builtin-sea-politics",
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
    tag: "广告标注",
    note: "品牌账号与达人合作内容必须显著标注 PR / 广告。",
    url: "https://www.zhihu.com/search?q=%E6%97%A5%E6%9C%AC%20%E6%9A%97%E5%B9%BF%E5%91%8A%20%E8%A7%84%E5%88%B6",
  },
  {
    id: "hot-kr-idol",
    title: "韩国「明星同款」文案被事务所发函",
    market: "kr",
    tag: "肖像权",
    note: "无授权的艺人关联暗示，属肖像与广告双重风险。",
    url: "https://www.zhihu.com/search?q=%E9%9F%A9%E5%9B%BD%20%E6%98%8E%E6%98%9F%E5%90%8C%E6%AC%BE%20%E8%82%96%E5%83%8F%E6%9D%83",
  },
  {
    id: "hot-sea-halal",
    title: "东南亚上新季：配料与比喻里的清真红线",
    market: "sea",
    tag: "清真禁忌",
    note: "涉猪、涉酒的口味词与宗教比喻会直接影响渠道准入。",
    url: "https://www.zhihu.com/search?q=%E4%B8%9C%E5%8D%97%E4%BA%9A%20halal%20%E7%A6%81%E5%BF%8C",
  },
  {
    id: "hot-all-absolute",
    title: "三地通用：绝对化与时间承诺仍是最高频翻车点",
    market: "all",
    tag: "绝对化宣称",
    note: "「100%」「七天见效」「零风险」在日韩东南亚都属高危。",
    url: "https://www.zhihu.com/search?q=%E8%B7%A8%E5%A2%83%20%E5%B9%BF%E5%91%8A%20%E7%BB%9D%E5%AF%B9%E5%8C%96%E7%94%A8%E8%AF%AD",
  },
];

const ZHIHU_API_BASE = "https://developer.zhihu.com";
const SEARCH_TIMEOUT_MS = 8000;
const SEARCH_RESULT_LIMIT = 6;

interface ZhihuSearchPayload {
  Code?: unknown;
  Data?: {
    Items?: unknown;
  };
}

type SearchStatus = "ok" | "empty" | "error";

interface SearchResult {
  items: Evidence[];
  status: SearchStatus;
  detail?: string;
}

function isZhihuApiConfigured(): boolean {
  return Boolean(process.env.ZHIHU_ACCESS_SECRET?.trim());
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

async function fetchZhihuSearch(
  path: string,
  query: string,
  count: number,
  via: Evidence["via"],
): Promise<SearchResult> {
  const secret = process.env.ZHIHU_ACCESS_SECRET?.trim();
  if (!secret) return { items: [], status: "error", detail: "no_secret" };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS);
  try {
    const url = new URL(`${ZHIHU_API_BASE}${path}`);
    url.searchParams.set("Query", query);
    url.searchParams.set("Count", String(count));
    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${secret}`,
        "X-Request-Timestamp": String(Math.floor(Date.now() / 1000)),
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) {
      return { items: [], status: "error", detail: `http_${response.status}` };
    }

    let payload: ZhihuSearchPayload;
    try {
      payload = (await response.json()) as ZhihuSearchPayload;
    } catch {
      return { items: [], status: "error", detail: "invalid_json" };
    }
    if (payload.Code !== 0) {
      return { items: [], status: "error", detail: `code_${String(payload.Code)}` };
    }
    if (!Array.isArray(payload.Data?.Items)) {
      return { items: [], status: "error", detail: "invalid_payload" };
    }

    const rawItems = payload.Data.Items;
    const items = rawItems.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const row = item as Record<string, unknown>;
      const title = asString(row.Title);
      const itemUrl = asString(row.Url);
      if (!title || !itemUrl) return [];
      return [{
        id: `ev-live-${via}-${rawItems.indexOf(item) + 1}`,
        title,
        url: itemUrl,
        via,
        author: asString(row.AuthorName) || undefined,
      }];
    });
    return { items, status: items.length ? "ok" : "empty" };
  } catch (error) {
    return {
      items: [],
      status: "error",
      detail: error instanceof Error && error.name === "AbortError" ? "timeout" : "network",
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 依据检索：并行调用知乎搜索与全网搜索；每个来源独立失败/空结果降级到对应 mock。
 * 返回值同时告知调用方「有没有真实来源命中」，让界面能诚实标注依据来源。
 */
export async function searchEvidenceDetailed(
  market: Market,
  keywords: string[] = [],
): Promise<{ items: Evidence[]; source: EvidenceSource }> {
  const base = MOCK_EVIDENCE[market] ?? [];
  if (!isZhihuApiConfigured()) {
    console.info(
      `[过海关][zhihu] 未配置 Access Secret，返回内置依据 market=${market} hits=${base.length}`,
    );
    return { items: base, source: "mock" };
  }

  const hints = [...new Set(
    keywords
      .map((keyword) => keyword.replace(/^\[[^\]]+\]\s*/, "").trim())
      .filter(Boolean)
      .map((keyword) => keyword.slice(0, 48)),
  )].join(" ");
  if (!hints) {
    console.info(
      `[过海关][zhihu] 无精确证据关键词，返回内置依据 market=${market} hits=${base.length}`,
    );
    return { items: base, source: "mock" };
  }
  const query = `${MARKET_LABEL[market]} ${hints}`.trim();
  const [zhihuResult, globalResult] = await Promise.all([
    fetchZhihuSearch("/api/v1/content/zhihu_search", query, 5, "zhihu"),
    fetchZhihuSearch("/api/v1/content/global_search", query, 5, "web"),
  ]);

  const zhihu = zhihuResult.status === "ok"
    ? zhihuResult.items
    : base.filter((item) => item.via === "zhihu");
  const global = globalResult.status === "ok"
    ? globalResult.items
    : base.filter((item) => item.via === "web");
  const seen = new Set<string>();
  const merged = [...zhihu, ...global]
    .filter((item) => {
      if (seen.has(item.url)) return false;
      seen.add(item.url);
      return true;
    })
    .slice(0, SEARCH_RESULT_LIMIT);

  console.info(
    `[过海关][zhihu] market=${market} zhihu=${zhihuResult.status}${zhihuResult.detail ? `:${zhihuResult.detail}` : ""} global=${globalResult.status}${globalResult.detail ? `:${globalResult.detail}` : ""} hits=${merged.length}`,
  );
  if (!merged.length) return { items: base, source: "mock" };
  const liveCount = Number(zhihuResult.status === "ok") + Number(globalResult.status === "ok");
  return { items: merged, source: liveCount === 2 ? "live" : "partial" };
}

export async function searchEvidence(
  market: Market,
  keywords: string[] = [],
): Promise<Evidence[]> {
  return (await searchEvidenceDetailed(market, keywords)).items;
}

export async function fetchHotRisks(): Promise<HotRisk[]> {
  return MOCK_HOT_RISKS;
}
