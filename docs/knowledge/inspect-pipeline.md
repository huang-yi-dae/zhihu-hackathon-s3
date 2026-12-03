# 过关流水线

[返回 Wiki 首页](./README.md)

**状态：** 已实现（产品 `0.1.2`）
**spec：** [2026-12-02-copy-customs-design.md](../specs/2026-12-02-copy-customs-design.md)
**源码：** `customs/src/lib/analysis/inspect.ts` · `signals.ts` · `types.ts`

## 流水线

```
inspectCopy(req)
 1. 取文本：req.text 或 sampleId 对应样本；为空抛 empty_text
 2. 规则层 runSignals(text, market)：命中必须带回原文 quote
 3. 依据检索 searchEvidence(market, ruleIds)：zhihu mock / cli 双模，失败回落内置
 4. LLM 层 llmChat()：注入海关方法论；无 key 直接返回 null
 5. 解析 parseLlmReport()：
      - quote 不在原文中 → 丢弃该条（防编造引用）
      - 规则层高危雷点未被覆盖 → 合并保留
      - 规则判定为 hold 时，不接受 LLM 的 clear
 6. 降级：样本且 market/platform 未改 → demo 预烘焙；否则 rulesFallback → rules
```

## 报告结构

`verdict` · `summary` · `risks[]` · `rewrite` · `toneTips[]` · `evidence[]` · `engine`

- `verdict`：`clear` 放行 / `recheck` 补检 / `hold` 扣关
- `risks[]`：`{id, severity, quote, reason, fix, marketTag}`
- `engine`：`live` / `demo` / `rules`，见 [zhihu-and-llm.md](./zhihu-and-llm.md)

## 判定规则

| 条件 | verdict |
| --- | --- |
| 存在 `high` 雷点 | `hold` |
| 有雷点但无 `high` | `recheck` |
| 无雷点 | `clear` |

## 规则表

源码：`customs/src/lib/analysis/signals.ts`，共 **32 条**规则定义：

| 分组 | 条数 | 覆盖 |
| --- | --- | --- |
| 通用（三市场共享） | 8 | 绝对化宣称、医疗功效、效果承诺、收益诱导、排名断言、贬低竞品、隐私索取、广告披露 |
| 日本 | 8 | 药机法口径、敬语与语气、称呼距离、比较广告、历史符号、数字忌讳、责任口径、未成年人 |
| 韩国 | 8 | 外貌评价、医美化宣称、名人关联、族群对立、广告披露、价格与面子、社会痛点、售后口径 |
| 东南亚 | 8 | 宗教比喻、清真忌讳、族群优越、肤色偏见、博彩联想、王室与政治、身体礼仪、价格与尊严 |

部分规则跨市场生效，因此各市场实际生效条数为 **jp 17 / kr 19 / sea 18**，均远超「每市场 ≥8」的要求。

`quote` 从命中位置按标点边界（含中文逗号、顿号）向两侧扩展，上限 48 字符，保证逐字出自原文。`signals.test.ts` 对此做断言。

## 样本

源码：`customs/src/lib/data/samples.ts`，**9 条**：3 市场 × 平台分散（每市场各 3 条，覆盖 TikTok / X / 海外社群 / 品牌对外），均含完整 `bakedReport`（`engine: "demo"`）。

`samples.test.ts` 断言：数量、市场分布、平台分散度、id 唯一、报告结构完整、**每条 quote 逐字出自样本原文**、至少一条 `hold`。

## 测试

```bash
cd customs && npm test   # node:test + tsx，28 项
```

覆盖：版本一致性守卫、规则引擎（命中 / 不命中 / quote 真实性 / 市场隔离 / 严重度排序）、样本数据完整性、编排四条分支（demo / 换市场回落 rules / 自粘 rules / 空文本）、LLM 解析防编造与防降级。
