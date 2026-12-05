# 过关流水线

[返回 Wiki 首页](./README.md)

**状态：** 已实现（产品 `0.4.0`）
**spec：** [2026-12-02-copy-customs-design.md](../specs/2026-12-02-copy-customs-design.md)
**源码：** `customs/src/lib/analysis/inspect.ts` · `signals.ts` · `types.ts` · `report.ts` · `facts.ts`

## 流水线

```
inspectCopy(req)
 1. 取文本：req.text 或 sampleId 对应样本；为空抛 empty_text
 2. 规则层 runSignals(text, market)：命中必须带回原文 quote
 3. 依据检索 searchEvidenceDetailed(market, ruleReasons)：并行调用知乎开放平台知乎搜索/全网搜索，每个来源失败或无密钥时独立回落对应 mock，并返回 live / partial / mock 证据来源
 4. LLM 层 llmChat()：注入海关方法论、可用证据 id / 标题 / 来源类型；无 key 直接返回 null
 5. 解析 parseLlmReport()：
      - quote 不在原文中 → 丢弃该条（防编造引用）
      - evidenceIds 只保留 prompt 中出现的真实 id
      - 同一 quote 合并时规则字段优先，严重度取更高值
      - verdict 不得低于合并后雷点计算值（high → hold；有雷点至少 recheck）
      - rewrite 新增原文没有的事实 → 整份实时结果作废并降级；每个敏感概念分别抽取 original 与 rewrite 中的出现并计算 positive / negative 极性，原文不存在同概念或极性不同即拒绝，同概念同极性允许正常改写与语序变化
      - 否定极性覆盖前缀 / 后缀否定、零值、失败、缺货与售罄等表达；数字事实按数值 + 单位归一化，7天 / 七天等价，但百分比、小数、符号与单位必须一致
      - 医疗功效与绝对化宣称词（治愈、治疗、祛斑、消炎、抗衰老、美白、生发、根治、疗效、药用、医疗级、100%、最强、第一、零风险、稳赚等）继续复用 signals 词表，并按同一概念 + 极性规则校验
      - 仅日本市场保留有效 translation，并标记 translationLanguage="ja"；日文含否定 / 零值 / 失败 / 缺货表达时直接拒绝，非负向敏感词映射回中文概念后只由中文 rewrite 支持，#PR 仅当 rewrite 也含 #PR 时放行；有无依据事实时只丢弃日文字段
 6. 降级：样本存在且 market/platform/trim 后文本逐字一致 → demo 预烘焙；否则 rulesFallback → rules。demo 保留预烘焙 evidence，evidenceSource 固定为 mock
```

## 报告结构

`verdict` · `summary` · `risks[]` · `rewrite` · `toneTips[]` · `evidence[]` · `confidence` · `translation?` · `translationLanguage?` · `engine` · `evidenceSource?`

- `verdict`：`clear` 放行 / `recheck` 补检 / `hold` 扣关
- `risks[]`：`{id, severity, confidence, quote, reason, fix, marketTag, evidenceIds}`
- `evidence[]`：`{id, title, url, via, author?}`；id 同时作为报告内锚点
- `confidence`：0–1，按雷点严重度加权平均并保留两位小数；无雷点使用保守基线
- `translation` / `translationLanguage`：仅日本报告可带 `ja` 日文定稿
- `engine`：`live` / `demo` / `rules`，界面统一显示「实时审校 / 演示报告 / 规则判定」，见 [zhihu-and-llm.md](./zhihu-and-llm.md)
- `evidenceSource`：`live` / `partial` / `mock`，只描述依据来源，不单独决定报告 engine；`demo` 固定为 `mock`
- 风险证据关联：规则风险与预烘焙风险使用 `matchEvidenceIds()`，按风险原因 / 修复与证据标题的关键词映射只挂相关依据；无匹配返回空数组，不再把全部证据挂到每条风险。报告归一化还会过滤不在 `report.evidence` 中的悬空 id

## 判定规则

| 条件 | verdict |
| --- | --- |
| 存在 `high` 雷点 | `hold` |
| 有雷点但无 `high` | `recheck` |
| 无雷点 | `clear` |

LLM 声明值只能提高、不能降低该计算结果。置信度只用于人工复核，不改变 verdict。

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

源码：`customs/src/lib/data/samples.ts`，**10 条**：3 市场 × 平台分散（jp 3 / kr 3 / sea 4，覆盖 TikTok / X / 海外社群 / 品牌对外），均含完整 `bakedReport`（`engine: "demo"`）。

判定分布：7 `hold` + 2 `recheck` + 1 `clear`。放行样本 `sea-brand-clean-launch`（东南亚 · 品牌对外）文案故意写干净：无绝对化功效、无宗教与族群敏感、无贬低竞品、无催单，`risks` 为空数组，`rewrite` 为可直接发布的定稿版式。

10 条预烘焙改写均通过 `findUnsupportedFacts()`：只保留原文已有事实，缺失信息使用 `[待补充：...]`；3 条日本样本带日文定稿，且均通过 `findUnsupportedTranslationFacts()`。样本只有在市场、平台与 `trim` 后文本逐字一致时才走 demo；`100%` 与 `100`、`3.5` 与 `35`、`#PR` 与 `PR` 都视为不同文案。

`samples.test.ts` 断言：数量与市场覆盖、平台分散度、id 唯一、报告结构完整（`clear` 必须 0 雷点，其余 ≥1）、**每条 quote 逐字出自样本原文**、三种判定（`clear` / `recheck` / `hold`）各至少一条、**放行样本原文跑 `runSignals` 必须零命中**、**预烘焙改写不含无依据事实**、**预烘焙日文定稿不含无依据事实**、**仅日本样本带日文定稿**、**所有风险 evidenceIds 都是报告 evidence 集合子集**、默认预填样本存在且为 `hold`。

## 过关台入口、口径与滚动

- `/inspect?sample=<id>` 进页面即自动送检；id 失效时回落默认扣关样本 `jp-tiktok-serum` 并说明。`/inspect?entry=<id>` 从本机关册回看并自动重查；无 query 时只预填，不自动送检。
- 无 query 进入时恢复上次成功送检的市场 / 平台；样本与关册入口优先使用入口自带口径。偏好存 `localStorage` 的 `customs_preferences`，`savePreferences` 同步更新 `useSyncExternalStore` 快照，避免同页导航读到旧缓存。
- 文案被手动修改后只清掉本地 `sampleId`，**不改写 URL**：改 URL 会让服务端按 query 或默认样本重新渲染并重挂载表单，刚输入的内容会被覆盖。
- 报告固定保存提交时的文案与口径；当前输入或口径变化时显示过期提示，可一键按当前输入重查。报告下方可直接换市场 / 平台重查。
- 送检成功后，只有用户没有自行滚动、没有继续输入、焦点不在编辑框时才滚到 `#customs-stamp`；系统偏好减少动效时直接跳转。清空会递增请求序号，使在飞响应作废，旧报告不会复活。

## 测试

```bash
cd customs && npm test   # node:test + tsx，160 项
```

覆盖：版本一致性守卫、规则引擎（命中 / 不命中 / quote 真实性 / 市场隔离 / 严重度排序）、报告归一化与置信度、事实编造检测（概念 + 极性、中文 / 阿拉伯数字等价、宣称词、认证 / 成分 / 库存 / PR 反向事实、日文敏感词与数字）、样本数据与预烘焙安全、编排分支与 demo 文本逐字一致性、prompt 证据注入、LLM 引用 / 证据 id / 置信度 / verdict / 日文解析、规则风险按主题关联证据且无悬空锚点、知乎客户端无密钥/双来源/单边失败降级及 live / partial / mock 来源、关册损坏记录过滤与存储失败、证据锚点 / 风险 chips / 整体置信度 / 日文栏组件、API 2000 字上限与 20 次/分钟基础限流，以及 OAuth 配置 / URL、state 与会话签名、换 Token / 用户拉取、回调参数与错误路径、认证端点限流、同源 logout、前端临时参数清理。
