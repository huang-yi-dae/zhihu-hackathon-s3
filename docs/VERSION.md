# 版本账本

从 **`0.0.0`** 起记。产品版本与 PRD 文档版本是两条轴；每条变更必须追加一行，禁止改历史行。

## 语义

- **MAJOR**：方向或赛道定位推翻、不可兼容的主路径变更
- **MINOR**：完整能力模块上线（如过关台可实时、OAuth 关册可用）
- **PATCH**：单个可交付小功能、样本/规则增补、体验修补

实现前（尚无 `customs/` 可运行包）：只维护本账本与 PRD；实现后同步 `customs/package.json` + `PRODUCT_VERSION`。

**当前产品版本：`0.3.0`**（真源：`customs/package.json` 与 `customs/src/lib/version.ts`，由 `customs/src/lib/version.test.ts` 守卫一致性）。

---

## 记录

| 日期 | 产品版本 | PRD 版本 | 摘要 | 关联 |
| --- | --- | --- | --- | --- |
| 2026-12-02 | `0.0.0` | `0.0.0` | 立项：主攻「过海关」；锁定方案一（文案海关诊断台）；市场日/韩/东南亚；文档体系按 Gradus 落在根 `docs/` | [快照](./prd/v0.0.0.md) · [spec](./specs/2026-12-02-copy-customs-design.md) · [Wiki](./knowledge/README.md) |
| 2026-12-02 | `0.0.0` | `0.1.0` | 增补：登录 L0→L3（先免登录）；双环境 ENV.Local.Test/Production；推送前迁移门禁；Auth Skill 规划；对照 `Wiki/.../Hackathon/auth` | [PRD](./PRD.md) · [auth](./auth/README.md) · [spec](./specs/2026-12-02-auth-env-release.md) · [身份](./knowledge/identity-and-auth.md) |
| 2026-12-02 | `0.0.0` | `0.1.0` | 实现计划落盘（尚未写业务代码）；路径 `docs/plans/2026-12-02-copy-customs-implementation.md`；**无需迁移** | [plan](./plans/2026-12-02-copy-customs-implementation.md) |
| 2026-12-02 | `0.0.1` | `0.1.0` | 脚手架 `customs/`（Next 16 + React 19 + TS + Tailwind 4）+ 版本轴 + 双环境文件约定（`.env.example` / `.env.local.test` / `.env.local.production` 全部 gitignore）；`npm run build` 通过；**无需迁移** | `customs/package.json` · `customs/src/lib/version.ts` · `customs/README.md` |
| 2026-12-02 | `0.1.0` | `0.1.0` | 过海关首个可演示里程碑：领域类型与海关方法论、32 条可解释规则引擎（命中必带原文 quote）、9 条演示样本与预烘焙报告、inspect 编排（规则→依据→LLM→demo/rules 诚实降级）、4 条 API、`/` 今日关口 + `/inspect` 过关台 + `/mine` 匿名关册（L0 免登录）；`npm test`（28 项）/ `lint` / `build` 全绿；**无需迁移** | [计划书](./submissions/copy-customs-计划书.md) · `customs/src/**` · [PROGRESS](../PROGRESS.md) |
| 2026-12-02 | `0.1.1` | `0.1.0` | 前端升级为「夜航关口」：深色航显、跨文化航线、状态灯、风险信号刻度与夜班关册；保留 L0 免登录、无 key 演示和 `live/demo/rules` 三态标注；1440/375 浏览器交互与溢出检查通过；**无需迁移** | [夜航 spec](./specs/2026-12-02-copy-customs-night-transit.md) · [方向审批](../customs/design-demos/direction-approved.md) · `customs/src/**` · `customs/screenshots/night-transit/` |
| 2026-12-02 | `0.1.2` | `0.1.0` | 视觉方向切换为亮色「瑞士审校台」：近白底、严格栅格、黑白灰层级、朱红审校标记与原文/定稿并置；替换夜航关口但业务接口与主路径不变；**无需迁移** | [瑞士审校台 spec](./specs/2026-12-02-copy-customs-swiss-desk.md) · [方向审批](../customs/design-demos/direction-approved.md) · `customs/src/**` · `customs/screenshots/swiss-desk/` |
| 2026-12-03 | `0.1.3` | `0.1.0` | 演示动线三处收口：`/inspect` 无 query 时默认预填扣关样本（`jp-tiktok-serum`，首页主 CTA 同步带该 sample）、新增第 10 条放行样本 `sea-brand-clean-launch`（`clear` / `risks: []` / 原文跑不出规则）、送检成功后平滑滚动到通关章锚点 `#customs-stamp`；视觉主题、登录分层与 `engine` 三态不变；`npm test`（31 项）/ `lint` / `build` 全绿；**无需迁移** | `customs/src/app/inspect/page.tsx` · `customs/src/app/page.tsx` · `customs/src/components/inspect/InspectForm.tsx` · `customs/src/lib/data/samples.ts` · [流水线](./knowledge/inspect-pipeline.md) |
| 2026-12-03 | `0.1.4` | `0.1.0` | CloudBase CloudRun 部署：Next.js standalone 多阶段 Dockerfile、`.dockerignore`、本地双环境文件与版本同步；服务 `copy-customs` 上线，公网页面与 API 均验证；第三方 LLM Key 仅通过 CloudRun 环境变量注入，不进代码/镜像/ZIP；`npm test`（31 项）/ `lint` / `build` 全绿；**无需迁移** | `customs/Dockerfile` · `customs/.dockerignore` · `customs/next.config.ts` · `customs/cloudbaserc.json` · [部署与发布](./knowledge/development-and-release.md) · [架构](./knowledge/architecture.md) |
| 2026-12-03 | `0.1.5` | `0.1.0` | 知乎开放平台搜索接入：服务端并行调用知乎搜索/全网搜索 HTTP API，Bearer + 时间戳鉴权，URL 去重，无密钥/失败/空结果降级 mock；`ZHIHU_ACCESS_SECRET` 仅 CloudRun 环境变量；`npm test`（34 项）/ `lint` / `build` 全绿；**无需迁移** | `customs/src/lib/zhihu/client.ts` · `customs/src/lib/zhihu/client.test.ts` · `customs/src/lib/analysis/inspect.ts` · [知乎与大模型](./knowledge/zhihu-and-llm.md) · [流水线](./knowledge/inspect-pipeline.md) |
| 2026-12-03 | `0.1.6` | `0.1.1` | 安全与健壮性收尾：CloudRun 安全 staging 打包并排除 `.env*`；inspect API 服务端 2000 字上限与 20 次/分钟基础限流；知乎/全网搜索按来源独立降级；PRD 升 `0.1.1` 并补 `v0.1.0` 快照；`npm test`（38 项）/ `lint` / `build` 全绿；**无需迁移** | `customs/scripts/prepare-cloudrun-staging.mjs` · `customs/src/app/api/inspect/route.ts` · `customs/src/lib/zhihu/client.ts` · [PRD](./PRD.md) · [快照](./prd/v0.1.0.md) · [部署与发布](./knowledge/development-and-release.md) |
| 2026-12-03 | `0.1.7` | `0.1.1` | StepFun 实时分析修复：完整海关 Prompt 实测超过 20 秒，LLM 默认超时调整为 60 秒；production 环境变量通过 CloudBase CLI 安全注入；`npm test`（38 项）/ `lint` / `build` 全绿；**无需迁移** | `customs/src/lib/llm/client.ts` · [知乎与大模型](./knowledge/zhihu-and-llm.md) · [部署与发布](./knowledge/development-and-release.md) |
| 2026-12-03 | `0.1.8` | `0.1.1` | StepFun 模型名修复：CloudRun 模型名由 `step5` 修正为 `step-5`，公网实时报告验证 `engine=live`；LLM 失败日志增加不含密钥的模型/端点/错误类型；`npm test`（38 项）/ `lint` / `build` 全绿；**无需迁移** | `customs/src/lib/llm/client.ts` · [知乎与大模型](./knowledge/zhihu-and-llm.md) · [部署与发布](./knowledge/development-and-release.md) |
| 2026-12-03 | `0.1.8` | `0.1.2` | 后续扩展功能登记（**无代码变更**）：PRD §8 重构为「原有后续项 + R1—R4 四波次 22 项 + 扩展边界」，并落盘逐项详设路线图（动机、知乎检索证据、数据结构与接口、验收、成本、依赖链、诚实边界）与上游调研（价差比对 / 同类竞品 / 赛道品类定位三问的可诚实实现形态、明确不做清单、证据 E1—E44）；提交期 M0 功能冻结；PRD 升 `0.1.2` 并补 `v0.1.1` 快照；产品版本不变；**无需迁移** | [PRD](./PRD.md) · [快照](./prd/v0.1.1.md) · [路线图](./plans/2026-12-03-后续扩展路线图.md) · [调研](./research/2026-12-03-功能扩展候选调研.md) · [产品与范围](./knowledge/product.md) |
| 2026-12-04 | `0.1.9` | `0.1.3` | 全量 UX 收口：样本 / 关册入口自动送检、失效链接回落、上次口径恢复、报告固定标注本次口径、输入变化过期提示与一键重查、清空撤销 / 关册二次确认、等待期不抢视口、在飞请求作废、复制三态、中文三态与证据来源标注、首页示例与样本真源统一；`npm test` 49/49、`lint` / `build` 通过，Playwright 58/58 主路径与 375/1440 检查通过（限流压测 429 为预期）；复审修复响应体竞态、demo 实时依据标注、规则修改清单、复制竞态、撤销恢复、跨标签页偏好、损坏记录与存储失败提示；PRD 升 `0.1.3` 并补 `v0.1.2` 快照；**无需迁移** | [PRD](./PRD.md) · [快照](./prd/v0.1.2.md) · [流水线](./knowledge/inspect-pipeline.md) · [身份](./knowledge/identity-and-auth.md) · [知乎与大模型](./knowledge/zhihu-and-llm.md) · [PROGRESS](../PROGRESS.md) |
| 2026-12-05 | `0.2.0` | `0.1.4` | 知乎 OAuth 完整能力模块：授权 URL / state 签名 Cookie / 服务端换 Token 与用户拉取 / `hash_id` 稳定 sub / 7 天 HMAC-SHA256 HttpOnly 会话 / `me` 与 `logout` / Navbar 与关册身份卡；保留 L0 免登录、localStorage 三键、旧关册兼容、无 key demo/rules 与知乎搜索降级；新增 38 项 OAuth / 会话 / 安全回归测试，`npm test` 87/87、`lint` / `build` 通过；真实知乎授权联调与部署仍待人工验证；PRD 升 `0.1.4` 并补 `v0.1.3` 快照；**无需迁移** | [PRD](./PRD.md) · [快照](./prd/v0.1.3.md) · [auth](./auth/README.md) · [身份](./knowledge/identity-and-auth.md) · `customs/src/lib/auth/*` · `customs/src/app/api/auth/*` |
| 2026-12-05 | `0.2.0` | `0.1.4` | 部署与真实联调：CloudRun 全量发布 `copy-customs-013`，公网首页 / me / login / callback 复验通过；知乎真实授权、刷新保持、关册身份卡、退出清除与重新登录均通过；产品版本不变；**无需迁移** | [部署与发布](./knowledge/development-and-release.md) · [身份](./knowledge/identity-and-auth.md) · [PROGRESS](../PROGRESS.md) |
| 2026-12-05 | `0.3.0` | `0.1.5` | 日本优先完整体验：新增报告归一化 / 置信度 / 稳定证据 id 与锚点、prompt 证据注入、LLM 证据 id 过滤、按 quote 保守合并与 verdict 下限、改写事实校验、日本语定稿与独立复制、首页 / 过关台日本 × TikTok 提示；10 条预烘焙报告去除无依据事实；`npm test` 116/116、`lint` / `build` 通过；PRD 升 `0.1.5` 并补 `v0.1.4` 快照；未修改知乎 OAuth 代码；**无需迁移** | [PRD](./PRD.md) · [快照](./prd/v0.1.4.md) · [流水线](./knowledge/inspect-pipeline.md) · [知乎与大模型](./knowledge/zhihu-and-llm.md) · `customs/src/lib/analysis/{report,facts,inspect}.ts` · `customs/src/components/inspect/*` |
| 2026-12-05 | `0.3.0` | `0.1.5` | 0.3.0 复审修复 4 个 P1 blocker（版本不变）：demo 仅 `trim` 后逐字匹配并固定预烘焙 mock 证据；事实校验增加中文 / 阿拉伯数字等价、医疗功效与绝对化宣称词、认证 / 成分 / 库存 / PR 极性校验；日文定稿增加敏感词与数字对照，无依据时只丢弃日文字段；`normalizeReport` 强制日本上下文与 verdict 下限；规则风险改为 `matchEvidenceIds()` 主题关联并过滤悬空锚点；新增回归测试后 `npm test` 136/136、`lint` / `build` 通过；**无需迁移** | [流水线](./knowledge/inspect-pipeline.md) · [知乎与大模型](./knowledge/zhihu-and-llm.md) · `customs/src/lib/analysis/{facts,report,inspect}.ts` · `customs/src/lib/data/samples.ts` · `customs/src/components/inspect/EvidenceList.tsx` |
| 2026-12-05 | `0.3.0` | `0.1.5` | 0.3.0 最终安全收敛与部署：事实校验改为“概念 + 极性”并覆盖正常语序、反向认证 / 成分 / 零库存、医疗新增与日文否定；证据窄映射消除误关联；`npm test` 160/160、`lint` / `build` 通过；CloudRun 全量部署后公网实时样本返回中文审校稿、日文定稿、可信度与证据 ID，改动样本文本不再返回预烘焙报告；**无需迁移** | [流水线](./knowledge/inspect-pipeline.md) · [部署与发布](./knowledge/development-and-release.md) · [PROGRESS](../PROGRESS.md) |
| 2026-12-05 | `0.3.1` | `0.1.5` | 首页减负：收敛为“一个主张、一个主动作、三个日本案例”，移除流程、今日雷区、审校原则与 10 条长列表；保留右侧示例报告与日本优先说明；封面截图同步更新；`npm test` 160/160、`lint` / `build` 通过；**无需迁移** | `customs/src/app/page.tsx` · [提交材料](./submissions/2026-12-05-初审提交材料.md) · [PROGRESS](../PROGRESS.md) |
