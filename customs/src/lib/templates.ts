import type { Market, Platform } from "./analysis/types";

export interface CopyTemplate {
  id: string;
  title: string;
  market: Market;
  platform: Platform;
  goal: string;
  summary: string;
  text: string;
  placeholders: string[];
  riskTags: string[];
}

export const copyTemplates: CopyTemplate[] = [
  {
    id: "jp-tiktok-beauty",
    title: "日本 TikTok 美妆口播",
    market: "jp",
    platform: "tiktok",
    goal: "以真实使用场景切入，口播分享并引导查看详情",
    summary: "美妆口播骨架，用真实场景与卖点引导查看详情。",
    text: "在[使用场景]里，想分享[产品名]。\n它吸引我的地方是[真实卖点]。\n想了解具体信息的朋友，可以查看商品页详情。",
    placeholders: ["[使用场景]", "[产品名]", "[真实卖点]"],
    riskTags: ["效果宣称", "广告标识", "绝对化用语"],
  },
  {
    id: "jp-x-tech-accessory",
    title: "日本 X 数码配件",
    market: "jp",
    platform: "x",
    goal: "用个人关注点介绍数码配件，并保留证据入口",
    summary: "数码配件发帖骨架，突出个人关注点并保留举证入口。",
    text: "[产品名]最近引起了我的注意。\n对我来说，值得关注的是[真实卖点]。\n相关细节可参考[可举证证据]，建议按自己的设备与使用需求确认。",
    placeholders: ["[产品名]", "[真实卖点]", "[可举证证据]"],
    riskTags: ["参数举证", "比较性表述", "广告标识"],
  },
  {
    id: "jp-brand-launch",
    title: "日本 品牌对外 新品上市",
    market: "jp",
    platform: "brand",
    goal: "统一新品卖点与发售信息，引导前往官方渠道",
    summary: "品牌新品上市骨架，统一卖点与官方信息口径。",
    text: "我们即将推出[产品名]。\n新品面向[使用场景]，主要特点是[真实卖点]。\n更多规格与发售信息请以官方渠道公布为准。",
    placeholders: ["[产品名]", "[使用场景]", "[真实卖点]"],
    riskTags: ["新品信息", "发售口径", "广告标识"],
  },
  {
    id: "kr-tiktok-beauty",
    title: "韩国 TikTok 美妆种草",
    market: "kr",
    platform: "tiktok",
    goal: "以个人视角承接使用场景，带动评论区交流",
    summary: "美妆种草口播骨架，以个人视角承接使用场景。",
    text: "[使用场景]里，想聊聊[产品名]。\n我先关注的是[真实卖点]，使用前会按页面说明确认适合自己的方式。\n你更在意哪一点？评论区聊聊。",
    placeholders: ["[使用场景]", "[产品名]", "[真实卖点]"],
    riskTags: ["效果宣称", "对比表述", "广告标识"],
  },
  {
    id: "sea-community-product",
    title: "东南亚 海外社群 产品种草",
    market: "sea",
    platform: "community",
    goal: "从社群场景问题出发，自然带出产品信息",
    summary: "海外社群种草骨架，用场景问题自然带出产品信息。",
    text: "群里的朋友如果也在找[使用场景]可用的[产品名]，可以看看这个整理：\n[真实卖点]\n具体信息建议以商品详情和官方说明为准，按自己的需求选择。",
    placeholders: ["[使用场景]", "[产品名]", "[真实卖点]"],
    riskTags: ["社群广告标识", "成分与功效", "本地化表述"],
  },
  {
    id: "sea-brand-launch",
    title: "东南亚 品牌对外 上市通知",
    market: "sea",
    platform: "brand",
    goal: "清晰传达上市信息，并引导核对官方详情",
    summary: "品牌上市通知骨架，明确官方渠道与适用条件。",
    text: "[产品名]现已在官方渠道公布上市信息。\n本产品面向[使用场景]，主要信息包括[真实卖点]。\n详情与适用条件请以官方页面为准。",
    placeholders: ["[产品名]", "[使用场景]", "[真实卖点]"],
    riskTags: ["上市信息", "适用条件", "广告标识"],
  },
];
