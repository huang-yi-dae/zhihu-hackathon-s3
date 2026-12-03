# 产品与范围

[返回 Wiki 首页](./README.md)

**状态：** 已实现（产品版本 `0.1.2`）
**核对：** PRD `0.1.0` · 2026-12-02

## 用途

帮助跨境运营把**宣传文案**在发布前按目标市场过文化与平台关，而不是做通用翻译或询盘诊断。

## 范围（当前波次）

- 输入：推广文案、品牌对外话术  
- 市场：`jp` / `kr` / `sea`  
- 平台：`tiktok` / `x` / `community` / `brand`  
- 输出：通关章 + 雷点 + 改写 + 依据  
- 身份：**L0 免登录**即可完成主路径；L1/L2 框架预留  

## 视觉方向（2026-12-02）

用户先在初稿中选择 B · 夜航关口，随后明确改为 **亮色瑞士审校台**。当前界面以近白底、严格栅格、黑白灰层级、朱红审校标记与原文/定稿并置呈现同一产品闭环；业务范围与 PRD 不变。方向记录与规格见 `customs/design-demos/direction-approved.md` 与 [瑞士审校台 spec](../specs/2026-12-02-copy-customs-swiss-desk.md)。

## 非范围（当前波次）

闯关主玩法、营销方案审查、多市场并行生成、真实发帖 API、询盘邮件主路径；不强制首交完成邮箱登录或官方 OAuth。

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
| 规则引擎 | `customs/src/lib/analysis/signals.ts` |
| 编排 | `customs/src/lib/analysis/inspect.ts` |
| 演示样本 | `customs/src/lib/data/samples.ts` |
| 方法论 | `customs/src/lib/framework/customs.ts` |

提交用计划书：[docs/submissions/copy-customs-计划书.md](../submissions/copy-customs-计划书.md)。
