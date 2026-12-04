# 知乎黑客松 S3 · Agent 指南

本仓库是知乎黑客松 S3（湾区共创季）参赛仓库。当前**主攻提交作品**为「过海关 Copy Customs」（AI × 出海）；`inquiry/`、`zhijian/`、`kanshan/` 为候选/资产，默认只读借鉴，不作为本轮主交付。

产品说明见 [README.md](./README.md)，需求真源见 [docs/PRD.md](./docs/PRD.md)，设计真源见 [docs/specs/](./docs/specs/)。

## 开始前

1. 先看当前工作树；不要覆盖用户已有的未提交改动。
2. 改「过海关」前，先读 [docs/knowledge/README.md](./docs/knowledge/README.md) 找到相关模块，并核对 [docs/PRD.md](./docs/PRD.md) 与对应 spec。
3. 借鉴工程模式时可只读 `inquiry/` / `zhijian/` / `kanshan/`；**不要**把主交付逻辑继续堆进这三个旧作品目录，除非用户明确要求。
4. 所有产品文档、PRD 各版本、spec、计划、知识库**只写在仓库根目录 `docs/` 下**，不要写到各子项目的 `docs/`（旧子项目内文档视为历史，不新增主交付文档）。

## 项目知识库（强制）

对照 Gradus 约定维护：

- 开始任务前，从 [项目 Wiki](./docs/knowledge/README.md) 找到相关模块，按需阅读并核对当前实现。
- 变更涉及产品行为、模块职责、接口、数据或运行方式时，**同步更新**对应知识页或其引用的正式文档，与实现一并提交。
- 维护细节见 Wiki 首页「维护规则」。

## 版本与 PRD 记录（强制）

本仓库从 **`0.0.0`** 起记录，两条轴分开：

| 轴 | 真源 | 何时递增 |
| --- | --- | --- |
| **产品版本** | 实现后：`customs/package.json` 的 `version` + `customs/src/lib/version.ts` 的 `PRODUCT_VERSION`（二者必须相等）；实现前以 [docs/VERSION.md](./docs/VERSION.md) 为准 | 每完成一个可独立交付的小功能，同一变更内 +patch（`0.0.1` → `0.0.2`…）；有破坏性范围或里程碑再升 minor/major |
| **PRD 文档版本** | [docs/PRD.md](./docs/PRD.md) 顶部版本行 | PRD 发生实质改版时递增；并把**改版前**正文快照落到 `docs/prd/vX.Y.Z.md` |

规则：

1. 每一次功能交付或 PRD 实质更新，都必须在 [docs/VERSION.md](./docs/VERSION.md) 追加一条记录：日期、版本号、变更摘要、关联路径。
2. 纯错别字、链接修复可不升版，但若改了需求语义必须升 PRD 版并快照。
3. 未完成代码、纯探索 spike 不升产品版本。
4. 实现落地后，版本同步守卫测试（若已添加）必须通过后再收尾。

## 不可破坏的边界（过海关）

- 第一版范围：推广文案 / 对外话术过「日·韩·东南亚」文化海关；平台调性含 TikTok / X / 海外社群 / 品牌对外。闯关与营销方案审查仅写在 PRD「后续」，不进第一版导航。
- **登录分层**：默认 **L0 免登录**即可完成核心过关；L1 普通登录、L2 观猹/知乎回调按 [docs/auth/README.md](./docs/auth/README.md) 与 Wiki 源任务书打开，不得让登录阻塞主路径。
- 无 key 必须能完整体验；演示 / 规则 / 实时三态诚实标注，禁止虚标「实时」。
- 密钥只进本地环境文件或部署平台 Secret/环境变量，不进代码、不进日志、不进 git。
- 知乎能力统一走 mock / 官方 HTTP API 双模客户端；失败分级日志并降级。

## 双环境本地文件

| 别名 | 文件 | 用途 |
| --- | --- | --- |
| ENV.Local.Test | `.env.local.test` | 测试 / 联调 |
| ENV.Local.Production | `.env.local.production` | 生产 |

二者必须 gitignore；用 `.env.example` 列变量名。加载脚本须显式指定环境，禁止默默连生产。

## 推送前迁移门禁

- 变更涉及持久化 schema 时：推送前检查是否需要迁移、迁移是否入库、目标环境如何应用。
- 无 schema 变更：在说明或 `docs/VERSION.md` 写明「无需迁移」。
- 未核对迁移不得把破坏旧库的代码推到共享分支 / 生产。

## 验证

- 常规改动至少跑与影响范围相符的检查；交付前 `lint` + `build` 必须绿。
- 文档与版本账本（`docs/VERSION.md`、PRD 快照、知识库）与代码变更同一批次更新。
- 有 DB 时，推送/发版前完成迁移门禁核对。
