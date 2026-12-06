# 过海关 Copy Customs · 实现进度

> 对照 [docs/plans/2026-12-02-copy-customs-implementation.md](./docs/plans/2026-12-02-copy-customs-implementation.md) 的 Task 1→9，以及后续两次视觉升级。
> **状态：产品 `0.4.0` 已完成全新改版并通过 197 项测试 / lint / build；首页直接送检、场景模板、风险总览、双稿对照与报告导出已上线。知乎 OAuth 真实授权、刷新保持、退出清除与重新登录均已通过。演示视频已补录至 `docs/submissions/assets/demo.mp4`（93.8 秒，含中文旁白、轻 BGM 与硬字幕）。**

## 与计划的偏离（已记录）

计划 Task 1 Step 1 要求 `Copy-Item -Recurse inquiry customs`。**仓库内不存在 `inquiry/`**，`zhijian/` 为空目录，`kanshan/` 不存在，因此无法只读复制工程骨架。

采取的替代路径：按计划指定的同一技术栈（Next.js 16 · React 19 · TypeScript · Tailwind 4 · OpenAI 兼容 LLM · 知乎 mock / 官方 HTTP API 双模）在 `customs/` 从零搭建骨架，其余约定（目录结构、版本轴、双环境文件、诚实降级、文档只写根 `docs/`）完全按计划执行。此偏离不影响任何验收指标。

## 任务进度

| Task | 内容 | 状态 |
| --- | --- | --- |
| 1 | 脚手架 `customs/` + 版本轴 + 双环境文件约定 | ✅ |
| 2 | `analysis/types.ts` + `framework/customs.ts` 方法论 | ✅ |
| 3 | `analysis/signals.ts` 规则引擎 + 测试 | ✅ 32 条定义，各市场生效 jp 17 / kr 19 / sea 18，命中必带 quote |
| 4 | 演示样本 + 预烘焙报告 + 测试 | ✅ 10 条，3 市场 × 平台分散，7 hold + 2 recheck + 1 clear |
| 5 | `analysis/inspect.ts` 编排 + 测试 | ✅ 规则 → 依据 → LLM → demo/rules |
| 6 | API `/api/inspect` `/samples` `/hot-risks` `/preferences` | ✅ 另含 `/api/auth/*` L1/L2 挂钩（如实 501） |
| 7 | `/inspect` 过关台 UI | ✅ 通关章 / 雷点 / 改写对照 / 依据，瑞士审校台主题 |
| 8 | `/` 今日关口 + `/mine` 匿名关册 | ✅ localStorage anonymousId，刷新保持已实测 |
| 9 | lint + build 全绿、计划书、版本 0.1.0、知识库补齐 | ✅ |
| 10 | 夜航关口前端升级 | ✅ 航显 / 航线 / 状态灯 / 风险刻度 / 夜班关册；版本 0.1.1 |
| 11 | 瑞士审校台亮色主题 | ✅ 严格栅格 / 朱红审校标记 / 原文定稿对照；版本 0.1.2 |
| 12 | 演示动线收口 | ✅ `/inspect` 默认预填扣关样本 + 第 10 条放行样本 + 送检后滚到通关章；版本 0.1.3 |
| 13 | CloudBase CloudRun 部署 | ✅ Next.js standalone 容器化；服务 `copy-customs`；公网首页 / 过关台 / 关册 / API 均验证；版本 0.1.4 |
| 14 | 知乎开放平台搜索接入 | ✅ 知乎搜索 + 全网搜索 HTTP API；无密钥/失败降级 mock；版本 0.1.5 |
| 15 | 安全与健壮性收尾 | ✅ CloudRun 安全 staging；API 2000 字/20 次每分钟限制；知乎搜索按来源降级；版本 0.1.6 |
| 16 | StepFun 实时分析超时调整 | ✅ 完整 Prompt 实测超过 20 秒，超时调整为 60 秒；版本 0.1.7 |
| 17 | StepFun 模型名修复 | ✅ CloudRun 模型名修正为 `step-5`，公网 `engine=live`；版本 0.1.8 |
| 18 | 全量 UX 收口 | ✅ 自动送检 / 口径恢复 / 过期重查 / 清空撤销 / 关册确认 / 中文三态与证据来源；版本 0.1.9 |
| 19 | 知乎 OAuth + 本站会话 | ✅ 已部署 `copy-customs-013`：授权跳转 / 签名 state / 换 Token / 用户拉取 / HttpOnly 会话 / me / logout / 前端身份态；87 项测试通过；真实授权、刷新保持、退出清除、重新登录均通过 |
| 20 | 日本优先 0.3.0 | ✅ 已部署：稳定证据锚点 / 风险与整体可信度 / prompt 证据注入 / 保守合并 / 改写事实校验 / 日本语定稿与独立复制；160 项测试通过；公网实时样本复验通过；未改 OAuth、无需迁移 |
| 21 | 首页减负 0.3.1 | ✅ 收敛为一个主张、一个主动作、三个日本案例；移除流程 / 雷区 / 原则 / 长列表；封面同步更新；160 项测试通过 |
| 22 | 首页文字清理 0.3.2 | ✅ 删除指定英文标签、说明文字、日本提示与页脚；只保留标题、按钮、示例报告和三个案例；160 项测试通过 |
| 23 | 全新改版 0.4.0 | ✅ Editorial Clearance OS 视觉、首页直接送检、6 个场景模板、风险总览、双稿对照、Markdown 导出 / 分享摘要 / 打印；197 项测试通过 |

## 验收结果（2026-12-02—2026-12-03 实测）

| 项 | 结果 | 证据 |
| --- | --- | --- |
| `npm test` | ✅ | `tests 116 / pass 116 / fail 0`（2026-12-05 实测） |
| `npm run lint` | ✅ | exit 0，无 error 无 warning |
| `npm run build` | ✅ | exit 0，11 条路由 |
| `/` `/inspect` `/mine` 可访问 | ✅ | 均 HTTP 200 |
| 样本 → engine=demo | ✅ | `jp-tiktok-serum` → `engine=demo verdict=hold risks=5`；`jp-x-gadget` → `engine=demo verdict=recheck risks=2` |
| 自粘高风险 → engine=rules 且 risks≥1 | ✅ | sea 文案 → `engine=rules verdict=hold risks=4`；jp 文案 → `engine=rules verdict=hold risks=4` |
| 干净文案 → clear | ✅ | `engine=rules verdict=clear risks=0` |
| `/mine` 免登录 + 刷新保持 | ✅ | 匿名 ID `anon_b80ead3d-…` 刷新前后一致，送检记录保留 |
| 夜航关口 1440/375 浏览器检查 | ✅ | 三页无横向溢出；demo→rules 切换正常；关册记录写入正常；控制台无错误 |
| 瑞士审校台 1440/375 浏览器检查 | ✅ | 三页无横向溢出；demo→rules 切换正常；关册记录写入正常；控制台无错误 |

## 0.1.3 追加验收（2026-12-03 实测，`next start`）

| 项 | 结果 | 证据 |
| --- | --- | --- |
| `/inspect` 无 query 默认扣关样本 | ✅ | 文案框预填 `jp-tiktok-serum`（57 字，「100%治愈痘痘肌…」）；首页主 CTA 指向 `/inspect?sample=jp-tiktok-serum` |
| `?sample=` 仍优先 | ✅ | `?sample=sea-brand-clean-launch` 预填该样本；`?sample=not-exist` 仍为空白表单 |
| 第 10 条放行样本可点可跑 | ✅ | 首页第 10 行「放行 / 东南亚 · 品牌对外 / 0 条雷点」→ `engine=demo verdict=clear risks=0` |
| 送检成功后滚到通关章 | ✅ | 扣关与放行样本均从 `scrollY=0` 平滑滚到 `596`，`#customs-stamp` 距顶 80px（不被吸顶导航遮挡）；切换样本再次送检仍滚动 |
| 失败不滚动 | ✅ | 清空后送检 → 提示「请先粘贴要送检的文案」，`scrollY=0` 且无报告节点 |
| 手改文案不被覆盖 | ✅ | 在样本页输入自有文案后内容保留，再次送检 `engine=规则引擎`（改文案即退出预烘焙） |
| 服务端日志无密钥 | ✅ | 仅输出 `[过海关][llm] 未配置 LLM_API_KEY，跳过实时分析` 等状态行 |

## 0.1.4 部署验收（2026-12-03 实测）

| 项 | 结果 | 证据 |
| --- | --- | --- |
| CloudRun 服务 | ✅ | `dae` / `copy-customs` / 在线版本 `copy-customs-003` / 流量 100% |
| 资源规格 | ✅ | `0.5 CPU / 1 GB / MinNum=0 / MaxNum=1` |
| 公网页面 | ✅ | `/`、`/inspect`、`/mine` 均 HTTP 200 |
| 公网 API | ✅ | `/api/samples`、`/api/hot-risks`、`POST /api/inspect` 均 HTTP 200 |
| 演示报告 | ✅ | `jp-tiktok-serum` → `engine=demo verdict=hold risks=5` |
| 密钥边界 | ✅ | 代码、镜像、ZIP 均无 `LLM_API_KEY`；仅 CloudRun 环境变量预留 |
| 本地双环境 | ✅ | `.env.local.test` / `.env.local.production` 已创建且被 gitignore |

公网地址：https://copy-customs-312944-12-1361113379.sh.run.tcloudbase.com

## 0.1.5 知乎搜索接入验收（2026-12-03）

| 项 | 结果 | 证据 |
| --- | --- | --- |
| 官方 CLI 初始化 | ✅ | CLI `0.7.0` / Skill `0.8.0` / Access Secret 密钥链有效 |
| 服务端搜索客户端 | ✅ | 知乎搜索 + 全网搜索并行调用，8 秒超时，URL 去重 |
| 无密钥降级 | ✅ | 不发起请求，直接返回内置 mock |
| API 失败降级 | ✅ | 业务错误返回 mock，不阻塞报告 |
| 单元测试 | ✅ | `npm test` 34/34 |
| 密钥边界 | ✅ | `ZHIHU_ACCESS_SECRET` 仅环境变量，不进代码/镜像/ZIP |

## 0.1.6 安全与健壮性收尾（2026-12-03）

| 项 | 结果 | 证据 |
| --- | --- | --- |
| CloudRun 安全打包 | ✅ | staging 仅复制构建必需文件，`.env*` 命中为 0 |
| CloudRun 发布 | ✅ | `copy-customs-008`，流量 100%，公网页面/API 复验通过 |
| API 长度限制 | ✅ | 超过 2000 字返回 `400 text_too_long` |
| API 基础限流 | ✅ | 同一 IP 超过 20 次/分钟返回 `429 rate_limited` |
| 知乎按来源降级 | ✅ | 单边失败时保留成功来源，失败来源回落 mock |
| 单元测试 | ✅ | `npm test` 38/38 |
| PRD | ✅ | 升 `0.1.1`，补 `docs/prd/v0.1.0.md` |

## 0.1.7 StepFun 实时分析修复（2026-12-03）

| 项 | 结果 | 证据 |
| --- | --- | --- |
| StepFun 兼容端点 | ✅ | `step-5` 简单请求 200 |
| 完整海关 Prompt | ✅ | 60 秒超时内返回有效 JSON |
| 实时超时 | ✅ | `llm/client.ts` 默认超时从 20s 调整为 60s |
| 环境变量上传 | ✅ | CloudBase CLI 上传 5 个非空 production 变量，未输出值 |

## 0.1.8 StepFun 模型名修复（2026-12-03）

| 项 | 结果 | 证据 |
| --- | --- | --- |
| CloudRun 模型名 | ✅ | 从错误的 `step5` 修正为 `step-5` |
| 公网实时报告 | ✅ | `engine=live verdict=hold risks=7 evidence=6` |
| 诊断日志 | ✅ | 失败时输出模型、端点、HTTP 状态与错误类型，不输出密钥 |
| 单元测试 | ✅ | `npm test` 38/38 |

## 0.1.9 全量 UX 收口（2026-12-04 本地实测）

| 项 | 结果 | 证据 |
| --- | --- | --- |
| 自动送检 | ✅ | 首页样本、关册记录进入 `/inspect` 后自动出报告；非法 sample 回落默认示例并说明 |
| 口径与过期 | ✅ | 通关章固定显示本次市场 / 平台；改文案或口径出现过期提示，可一键按当前输入重查 |
| 撤销与确认 | ✅ | 清空支持 8 秒撤销；关册清空二次确认，取消不删除 |
| 等待与竞态 | ✅ | 用户滚动或输入时不抢视口；清空作废在飞请求，旧报告不复活 |
| 复制与错误 | ✅ | 复制成功 / 失败三态；空文案、限流等错误为可行动中文 |
| 文案与来源 | ✅ | 界面不暴露 `engine=`、规则 id 或登录术语；证据区说明实时 / 部分 / 内置示例 |
| 响应式 | ✅ | Playwright 375 / 1440 检查，首页 / 过关台 / 关册均无横向溢出 |
| 自动回归 | ✅ | `npm test` 49/49；`tsc --noEmit`、`npm run lint`、`npm run build` 均通过 |
| 复审修复 | ✅ | 响应体读完二次校验请求序号；demo + 实时依据如实标注；规则模式显示修改清单；复制结果 token 防竞态；撤销恢复报告；跨标签页偏好刷新；损坏记录过滤；存储失败提示；确认框焦点管理；长串换行 |
| 浏览器主路径 | ✅ | Playwright 58/58 通过；覆盖响应体竞态、复制竞态、撤销恢复报告、规则修改清单、限流文案与 375/1440 布局；预期 429 已从控制台意外错误中排除 |
| 图像人工抽查 | ⚠️ | 截图已保存到本机临时目录；当前宿主禁用图像读取，未完成人工视觉抽查 |

## 0.1.9 CloudRun 部署与公网复验（2026-12-04）

| 项 | 结果 | 证据 |
| --- | --- | --- |
| Git 发布 | ✅ | `690b454` 已推送 `origin/master` |
| CloudRun 版本 | ✅ | `copy-customs-012`，状态 `normal`，流量 `100%` |
| 公网页面 | ✅ | `/`、`/inspect`、`/mine` 均 HTTP 200，页面含产品版本 `0.1.9` |
| 公网 API | ✅ | `/api/samples`、`/api/hot-risks`、`POST /api/inspect` 均 HTTP 200 |
| 实时样本报告 | ✅ | `jp-tiktok-serum` → `engine=live`、`evidenceSource=live`、`verdict=hold`、7 条雷点、6 条依据 |
| 实时自粘报告 | ✅ | 干净保湿文案 → `engine=live`、`evidenceSource=live`、`verdict=clear`、0 条雷点 |
| 公网浏览器冒烟 | ✅ | 首页 0.1.9 / 改稿流程；样本自动出实时报告；口径、依据、扣关章、复制均正确；375 无横向溢出；无 pageerror |
| 测试域名确认页 | ✅ | CloudBase 测试域名首次显示“确定访问”确认页；真实浏览器点击确认后正常进入应用 |

## 0.3.0 日本优先验收（2026-12-05 本地实测）

| 项 | 结果 | 证据 |
| --- | --- | --- |
| 证据与置信度 | ✅ | 内置 / 实时证据稳定 id；报告内锚点与风险 chips；规则 / LLM 置信度夹紧；整体置信度按严重度加权 |
| 安全合并 | ✅ | 同 quote 规则字段优先、严重度取更高值；verdict 不低于计算值；伪造证据 id 被过滤 |
| 事实校验 | ✅ | 数字 / 认证 / 测试 / 库存 / 赠品 / PR / 成分新增会降级；10 条预烘焙改写全部通过 |
| 日本语定稿 | ✅ | 3 条日本样本带 `ja` 定稿；第三栏与独立复制按钮；其他市场隐藏 |
| demo 边界 | ✅ | 样本存在且市场 / 平台 / 归一化文本一致才走 demo |
| 自动回归 | ✅ | `npm test` 160/160；`npm run lint`、`npm run build` 通过 |
| 发布边界 | ✅ | 已部署并完成公网实时样本复验；未修改知乎 OAuth 代码；无需迁移 |

## 注意事项

- 本机首次 `npm install` 若在依赖解析阶段长时间停滞：使用 `npm install --legacy-peer-deps`，并确保 `NODE_ENV` 非 `production`（否则 devDependencies 会被跳过）。
- 用 Git Bash 的 `curl` 发送中文 JSON 会出现编码损坏，导致误判规则未命中。验证 API 请用 Node `fetch` 或浏览器。

## 未完成（非验收项）

- 无

## 已补齐（原未完成项）

- 演示视频：`docs/submissions/assets/demo.mp4`（93.8 秒 · 1920×1080 · 25fps · H.264 · 中文旁白 / 轻 BGM / 硬字幕）；公网可运行链接已完成。
- `verdict: "clear"` 的演示样本：`0.1.3` 新增第 10 条 `sea-brand-clean-launch`（东南亚 · 品牌对外），`risks` 为空数组、原文跑 `runSignals` 零命中，首页样本列表可直接点开。
