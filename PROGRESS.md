# 过海关 Copy Customs · 实现进度

> 对照 [docs/plans/2026-12-02-copy-customs-implementation.md](./docs/plans/2026-12-02-copy-customs-implementation.md) 的 Task 1→9，以及后续两次视觉升级。
> **状态：全部完成，产品版本 `0.1.2`。**

## 与计划的偏离（已记录）

计划 Task 1 Step 1 要求 `Copy-Item -Recurse inquiry customs`。**仓库内不存在 `inquiry/`**，`zhijian/` 为空目录，`kanshan/` 不存在，因此无法只读复制工程骨架。

采取的替代路径：按计划指定的同一技术栈（Next.js 16 · React 19 · TypeScript · Tailwind 4 · OpenAI 兼容 LLM · 知乎 mock/cli 双模）在 `customs/` 从零搭建骨架，其余约定（目录结构、版本轴、双环境文件、诚实降级、文档只写根 `docs/`）完全按计划执行。此偏离不影响任何验收指标。

## 任务进度

| Task | 内容 | 状态 |
| --- | --- | --- |
| 1 | 脚手架 `customs/` + 版本轴 + 双环境文件约定 | ✅ |
| 2 | `analysis/types.ts` + `framework/customs.ts` 方法论 | ✅ |
| 3 | `analysis/signals.ts` 规则引擎 + 测试 | ✅ 32 条定义，各市场生效 jp 17 / kr 19 / sea 18，命中必带 quote |
| 4 | 9 条演示样本 + 预烘焙报告 + 测试 | ✅ 3 市场 × 平台分散，7 hold + 2 recheck |
| 5 | `analysis/inspect.ts` 编排 + 测试 | ✅ 规则 → 依据 → LLM → demo/rules |
| 6 | API `/api/inspect` `/samples` `/hot-risks` `/preferences` | ✅ 另含 `/api/auth/*` L1/L2 挂钩（如实 501） |
| 7 | `/inspect` 过关台 UI | ✅ 通关章 / 雷点 / 改写对照 / 依据，瑞士审校台主题 |
| 8 | `/` 今日关口 + `/mine` 匿名关册 | ✅ localStorage anonymousId，刷新保持已实测 |
| 9 | lint + build 全绿、计划书、版本 0.1.0、知识库补齐 | ✅ |
| 10 | 夜航关口前端升级 | ✅ 航显 / 航线 / 状态灯 / 风险刻度 / 夜班关册；版本 0.1.1 |
| 11 | 瑞士审校台亮色主题 | ✅ 严格栅格 / 朱红审校标记 / 原文定稿对照；版本 0.1.2 |

## 验收结果（2026-12-02 实测）

| 项 | 结果 | 证据 |
| --- | --- | --- |
| `npm test` | ✅ | `tests 28 / pass 28 / fail 0` |
| `npm run lint` | ✅ | exit 0，无 error 无 warning |
| `npm run build` | ✅ | exit 0，11 条路由 |
| `/` `/inspect` `/mine` 可访问 | ✅ | 均 HTTP 200 |
| 样本 → engine=demo | ✅ | `jp-tiktok-serum` → `engine=demo verdict=hold risks=5`；`jp-x-gadget` → `engine=demo verdict=recheck risks=2` |
| 自粘高风险 → engine=rules 且 risks≥1 | ✅ | sea 文案 → `engine=rules verdict=hold risks=4`；jp 文案 → `engine=rules verdict=hold risks=4` |
| 干净文案 → clear | ✅ | `engine=rules verdict=clear risks=0` |
| `/mine` 免登录 + 刷新保持 | ✅ | 匿名 ID `anon_b80ead3d-…` 刷新前后一致，送检记录保留 |
| 夜航关口 1440/375 浏览器检查 | ✅ | 三页无横向溢出；demo→rules 切换正常；关册记录写入正常；控制台无错误 |
| 瑞士审校台 1440/375 浏览器检查 | ✅ | 三页无横向溢出；demo→rules 切换正常；关册记录写入正常；控制台无错误 |
| 服务端日志无密钥 | ✅ | 仅输出 `[过海关][llm] 未配置 LLM_API_KEY，跳过实时分析` 等状态行 |

## 注意事项

- 本机首次 `npm install` 若在依赖解析阶段长时间停滞：使用 `npm install --legacy-peer-deps`，并确保 `NODE_ENV` 非 `production`（否则 devDependencies 会被跳过）。
- 用 Git Bash 的 `curl` 发送中文 JSON 会出现编码损坏，导致误判规则未命中。验证 API 请用 Node `fetch` 或浏览器。

## 未完成（非验收项）

- 公网可运行链接与演示视频（需部署，属提交材料而非代码交付）
- `verdict: "clear"` 的演示样本：spec 要求「至少 1 个 hold、若干 recheck、避免全是 clear」，当前 7 hold + 2 recheck 已满足；放行态可由用户自粘干净文案实时触发
