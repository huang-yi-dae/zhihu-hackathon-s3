# 产品与范围

[返回 Wiki 首页](./README.md)

**状态：** 已实现（产品版本 `0.4.0`）
**核对：** PRD `0.2.0` · 2026-12-06

## 用途

帮助跨境运营把**宣传文案**在发布前按目标市场过文化与平台关，而不是做通用翻译或询盘诊断。

## 范围（当前波次）

- 输入：推广文案、品牌对外话术
- 市场：`jp` / `kr` / `sea`
- 平台：`tiktok` / `x` / `community` / `brand`
- 输出：通关章 + 风险总览 + 雷点（可信度 / 证据锚点）+ 中文改写 + 依据；日本市场额外提供日文定稿
- 新能力：首页直接送检、6 个场景模板、双稿对照、Markdown 导出 / 分享摘要 / 打印
- 优先级：本版优先打磨日本 × TikTok；韩国 / 东南亚仍可完整体验
- 身份：**L0 免登录**即可完成主路径；知乎 L2 可选登录已实现，L1 未实现；关册仍只存本机

## 视觉方向（2026-12-02）

用户先在初稿中选择 B · 夜航关口，随后明确改为 **亮色瑞士审校台**。当前界面以近白底、严格栅格、黑白灰层级、朱红审校标记与原文/定稿并置呈现同一产品闭环；业务范围与 PRD 不变。方向记录与规格见 `customs/design-demos/direction-approved.md` 与 [瑞士审校台 spec](../specs/2026-12-02-copy-customs-swiss-desk.md)。

## 体验原则（0.1.9）

复杂判断留在系统：样本 / 关册入口自动送检，失效链接自动回落，上次成功口径自动恢复；报告固定说明本次文案与市场 / 平台，输入变化时标记过期并给出一键重查。清空可撤销，关册清空需确认；等待期不抢用户视口；界面只展示用户此刻需要的中文状态与依据来源，不暴露规则 id、`engine=` 或未启用登录术语。

## 非范围（当前波次）

闯关主玩法、营销方案审查、多市场并行生成、真实发帖 API、询盘邮件主路径；不强制邮箱登录。知乎 OAuth 已部署，真实授权、刷新保持、退出清除与重新登录均已通过；关册云同步不在当前范围。

## 后续扩展（已登记，未实现）

22 项扩展功能按 R1—R4 四波次登记在 [PRD §8](../PRD.md)，逐项详设、证据与验收在 [后续扩展路线图](../plans/2026-12-03-后续扩展路线图.md)，上游检索调研在 [功能扩展候选调研](../research/2026-12-03-功能扩展候选调研.md)。

要点：R1（价格表述、价格带、比较广告、品类 × 市场矩阵、披露标注、举证清单、商标词）只动规则层与报告字段，无外部依赖；R2 中 F08 的日本语定稿已在 `0.3.0` 落地，回译对照与其他语种仍在后续；R3 接真实数据；R4 是形态与协作。其余扩展仍不在产品 `0.3.0` 范围内。

## 备选与历史

| 项 | 位置 | 说明 |
| --- | --- | --- |
| 备选 C 看山有一单 | 仅 PRD「后续」 | 不进 v0 |
| 询盘医生 / 知辨 / 看山伴侣 | `inquiry/` `zhijian/` `kanshan/` | 候选资产，默认只读 |

## 源码

实现目录：`customs/`（已创建）。

| 能力 | 路径 |
| --- | --- |
| 今日关口 | `customs/src/app/page.tsx` |
| 过关台 | `customs/src/app/inspect/page.tsx` · `customs/src/components/inspect/*` |
| 我的关册 | `customs/src/app/mine/page.tsx` · `customs/src/components/mine/GateBookPanel.tsx` |
| 知乎登录 | `customs/src/lib/auth/*` · `customs/src/app/api/auth/*` |
| 规则引擎 | `customs/src/lib/analysis/signals.ts` |
| 编排 | `customs/src/lib/analysis/inspect.ts` |
| 报告归一化 / 置信度 | `customs/src/lib/analysis/report.ts` |
| 改写事实校验 | `customs/src/lib/analysis/facts.ts` |
| 演示样本 | `customs/src/lib/data/samples.ts` |
| 方法论 | `customs/src/lib/framework/customs.ts` |

提交用计划书：[docs/submissions/copy-customs-计划书.md](../submissions/copy-customs-计划书.md)。
