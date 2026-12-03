# 知乎与大模型

[返回 Wiki 首页](./README.md)

**状态：** 已实现（产品 `0.1.2`）
**源码：** `customs/src/lib/zhihu/client.ts` · `customs/src/lib/llm/client.ts`

## 知乎能力

| 能力 | 产品用途 | 当前实现 |
| --- | --- | --- |
| 热榜 | 今日关口「今日雷区」 | `fetchHotRisks()`，内置 mock 卡片，接口回传 `source: "mock"` |
| 知乎搜索 | 跨境文案 / 踩坑经验依据 | `searchEvidence()`，按市场返回内置依据（`via: "zhihu"`） |
| 全网搜索 | 政策与敏感点补充 | 同上（`via: "web"`） |
| 直答 Agent | 实时过关报告 | 未接入；当前实时路径只走直连 LLM |
| OAuth | 我的关册偏好 | L2 挂钩，`/api/auth/*` 如实返回 501 |

`isZhihuCliEnabled()` 同时要求 `ZHIHU_CLI_ENABLED=true` 与非空 `ZHIHU_CLI_PATH`。**cli 模式本版本未接入**：即使配置了也会回落内置依据并打印说明日志，不伪造 cli 调用结果。首页「今日雷区」标注来源，界面上不会把 mock 说成实时抓取。

## 大模型

- OpenAI 兼容直连：`LLM_BASE_URL` / `LLM_API_KEY` / `LLM_MODEL`
- `readLlmConfig()` 读不到 `LLM_API_KEY` 时直接返回 `null`，不发请求、不等待
- Prompt 注入海关方法论（`framework/customs.ts`）：安全 → 文化 → 平台调性 → 改写
- 请求超时 20s；非 2xx、空响应、解析失败一律降级，不抛给用户

### 两道防编造闸门

1. **quote 必须逐字出自原文**：`parseLlmReport()` 丢弃原文中不存在的引用
2. **规则高危不可被降级**：规则层判定 `hold` 时，不接受 LLM 返回的 `clear`

## engine 三态

| engine | 条件 | 界面文案 |
| --- | --- | --- |
| `live` | 配置了 key 且返回可用 JSON | 实时 |
| `demo` | 演示样本且 market/platform 未改 | 演示数据 |
| `rules` | 其余情况 | 规则引擎 |

`EngineBadge` 组件在通关章旁同时显示中文标注与 `engine=xxx` 原值。

## 红线（已落实）

- 禁止虚标实时：`engine` 由代码路径决定，不由前端传参
- 禁止日志打印密钥：`llm/client.ts` 只打印 `model` 名与状态码，不打印 key 与完整 prompt
- 无 key 必须可完整体验：`inspect.test.ts` 在删除 `LLM_API_KEY` 的环境下断言 demo / rules 两条路径均可产出完整报告
