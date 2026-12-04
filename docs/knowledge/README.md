# 过海关 · 项目 Wiki

「过海关 Copy Customs」是知乎黑客松 S3（AI × 出海）主攻作品：把推广文案与对外话术送进日·韩·东南亚文化海关，输出通关章、雷点、本地化定稿与知乎依据。

本 Wiki 对照 Gradus 仓库的 `docs/knowledge` + 根 `AGENTS.md` 约定：按模块说明**怎么运转、数据归谁、读哪里、变更时保什么**。

| 模块 | 覆盖内容 |
| --- | --- |
| [产品与范围](./product.md) | 定位、用户、边界、后续与备选 |
| [系统架构](./architecture.md) | 目录、页面、请求流、与旧三作关系 |
| [过关流水线](./inspect-pipeline.md) | 规则 / 检索 / LLM、报告结构、样本 |
| [知乎与大模型](./zhihu-and-llm.md) | 知乎/全网搜索、热榜 mock、LLM 三态降级与日志红线 |
| [身份与登录](./identity-and-auth.md) | L0–L3 分层、会话契约、未来 Auth Skill |
| [开发与版本发布](./development-and-release.md) | 双环境 ENV.Local.*、版本轴、迁移门禁 |

## 相关文档

- 需求真源：[PRD](../PRD.md) · 快照目录：[prd/](../prd/)
- 设计 spec：[specs/](../specs/)
- 登录分层索引：[auth/](../auth/README.md)
- 版本账本：[VERSION.md](../VERSION.md)
- Agent 规则：[AGENTS.md](../../AGENTS.md)

## 维护规则

1. 每次变更收尾时，对照模块页检查产品行为、模块边界、接口、数据模型、配置和运行方式有无变化。涉及这些内容时，在同一变更里同步页面。
2. 每个主题写清用途、入口、主要数据流、关键约定和源码链接（实现后补路径）。新模块单独建页并在本页登记。
3. 用实现与用户确认的决策核对描述；区分「已实现 / 计划中 / 仅演示」。涉及版本时注明版本号与日期。
4. PRD 实质改版：更新 `docs/PRD.md`、写入 `docs/prd/vX.Y.Z.md` 快照、在 `docs/VERSION.md` 记账。
5. 每完成一个可交付小功能：递增产品版本（自 `0.0.0` 起）、更新 `VERSION.md`，实现后同步 `package.json` 与 `PRODUCT_VERSION`。
