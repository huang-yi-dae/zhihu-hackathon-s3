# 知乎与大模型

[返回 Wiki 首页](./README.md)

**状态：** 已实现（产品 `0.3.0`）
**源码：** `customs/src/lib/zhihu/client.ts` · `customs/src/lib/llm/client.ts` · `customs/src/lib/auth/zhihu-oauth.ts`

## 知乎能力

| 能力 | 产品用途 | 当前实现 |
| --- | --- | --- |
| 热榜 | 今日关口「今日雷区」 | `fetchHotRisks()`，内置 mock 卡片，接口回传 `source: "mock"` |
| 知乎搜索 | 跨境文案 / 踩坑经验依据 | `searchEvidenceDetailed()` 调用知乎开放平台 `zhihu_search`，返回真实回答/文章（`via: "zhihu"`） |
| 全网搜索 | 政策与敏感点补充 | `searchEvidenceDetailed()` 并行调用 `global_search`（`via: "web"`） |
| 直答 Agent | 实时过关报告 | 未接入；当前实时路径只走直连 LLM |
| OAuth | 知乎身份登录 | 已实现授权 / state / 换 Token / `hash_id` / 本站签名会话；关册仍只存本机；真实联调与部署待人工验证 |

服务端通过 `ZHIHU_ACCESS_SECRET` 调用知乎开放平台搜索 HTTP API，请求头使用 Bearer 鉴权与秒级 `X-Request-Timestamp`。知乎搜索与全网搜索并行执行、按 URL 去重；每个来源在无密钥、超时、鉴权失败、配额耗尽或空结果时独立回落对应 mock。`searchEvidenceDetailed()` 同时返回 `evidenceSource`：全部真实为 `live`、部分真实为 `partial`、全部回落为 `mock`。内置依据使用 `ev-builtin-*`，实时依据按来源编号为 `ev-live-zhihu-N` / `ev-live-web-N`，供报告锚点与 LLM 引用校验使用。日志只输出来源状态、错误类别和命中数量，不输出 Secret、查询词或完整响应。首页「今日雷区」仍为人工策划 mock 卡片，接口如实返回 `source: "mock"`。知乎搜索只更新依据来源，不单独把报告 `engine` 标为 `live`。

知乎 OAuth 使用独立变量 `ZHIHU_OAUTH_APP_ID` / `ZHIHU_OAUTH_APP_SECRET` / `ZHIHU_OAUTH_REDIRECT_URI`，可选 `AUTH_SESSION_SECRET`。`ZHIHU_ACCESS_SECRET` 与 OAuth 无关，禁止复用于登录或会话签名。OAuth 回调失败只写稳定短码，不记录 token / code / app_key / 知乎原始错误。

## 大模型

- OpenAI 兼容直连：`LLM_BASE_URL` / `LLM_API_KEY` / `LLM_MODEL`
- `readLlmConfig()` 读不到 `LLM_API_KEY` 时直接返回 `null`，不发请求、不等待
- Prompt 注入海关方法论与可用证据 id / 标题 / 来源类型（`framework/customs.ts`）：安全 → 文化 → 平台调性 → 改写
- 请求超时 60s；非 2xx、空响应、解析失败一律降级，不抛给用户
- 输出契约含每条风险 `confidence` / `evidenceIds`；日本市场额外含 `translation`

### 防编造与防降级闸门

1. **quote 必须逐字出自原文**：`parseLlmReport()` 丢弃原文中不存在的引用
2. **evidenceIds 必须来自 prompt**：伪造 id 会被过滤
3. **规则高危不可被降级**：同一 quote 规则字段优先、严重度取更高值，verdict 不低于合并后计算值
4. **改写事实必须由原文支持**：`findUnsupportedFacts()` 对每个敏感事实取匹配前后各 6 个字符并扩展到标点边界，经 NFKC / 小写 / 去空白 / 中文数字归一化后必须在原文中找到同窗口；医疗功效与绝对化宣称词继续复用 `signals` 词表，7天 / 七天保持等价；发现无依据事实时实时结果整份降级
5. **日文定稿事实必须由中文 rewrite 支持**：`findUnsupportedTranslationFacts()` 遇到否定 / 零值 / 失败 / 缺货表达直接拒绝；非负向日文认证、测试 / 临床、库存 / 入荷、成分 / 配合、酒精、赠品、PR / 广告等词映射回中文概念后，只由中文 rewrite 校验，#PR 仅当 rewrite 也含 #PR 时放行；有无依据事实时只丢弃 `translation`，保留中文报告
6. **证据关联按主题匹配**：规则风险使用 `matchEvidenceIds()` 按原因 / 修复与证据标题关键词关联，无匹配时为空数组；报告归一化过滤悬空证据 id

## engine 三态

| engine | 条件 | 界面文案 |
| --- | --- | --- |
| `live` | 配置了 key 且返回可用 JSON | 实时审校 |
| `demo` | 样本存在且 market / platform / `trim` 后文本逐字一致 | 演示报告（证据固定为预烘焙 mock） |
| `rules` | 其余情况 | 规则判定 |

`EngineBadge` 只显示中文产品标注，不向用户暴露 `engine=xxx`。`EngineNote` 说明当前判定方式；`EvidenceList` 另行说明依据是实时检索、部分实时还是内置示例，两种来源不混为一谈；demo 始终展示预烘焙内置示例。

## 红线（已落实）

- 禁止虚标实时：`engine` 由代码路径决定，不由前端传参
- 禁止日志打印密钥：`llm/client.ts` 失败时只打印模型、端点、HTTP 状态与错误类型；知乎客户端只打印市场、来源状态与命中数量，不打印 Access Secret、查询词或完整响应
- 无 key 必须可完整体验：`inspect.test.ts` 在删除 `LLM_API_KEY` / `ZHIHU_ACCESS_SECRET` 的环境下断言 demo / rules 两条路径均可产出完整报告
