# customs/ · Agent 运行约定

本包是「过海关 Copy Customs」的实现目录。仓库级规则见根 [AGENTS.md](../AGENTS.md)，本文件只补充本包内的工程约定。

## 文档位置

- **不要**在 `customs/docs/` 新建主交付文档。PRD、spec、计划、知识库、版本账本一律写在仓库根 `docs/`。
- 主交付文档仍只写根 `docs/`；`customs/` 内允许保留 `README.md`、本文件，以及 `design-demos/`、`screenshots/` 过程产物。
- 当前视觉真源：[docs/specs/2026-12-02-copy-customs-swiss-desk.md](../docs/specs/2026-12-02-copy-customs-swiss-desk.md)；历史探索材料不是需求真源。

## 版本

- `package.json` 的 `version` 与 `src/lib/version.ts` 的 `PRODUCT_VERSION` 必须相等，由 `src/lib/version.test.ts` 守卫。
- 每完成一个可独立交付的小功能：同步这两处 + 根 `docs/VERSION.md`；无持久化 schema 时写「无需迁移」。

## 不可破坏的约束

- 主路径 L0 免登录，`/inspect` 不得要求登录。
- 无 key 必须可完整体验；`engine` 只能是 `live` / `demo` / `rules`，禁止虚标实时。
- 规则命中必须带原文 `quote`；LLM 返回的 `quote` 不在原文中即丢弃。
- 密钥只进 `.env.local*`（已 gitignore）或 CloudRun 环境变量，不进代码、日志、git。
- 视觉上不用紫色渐变主视觉、不堆 emoji 图标。

## 验收

```bash
npm test && npm run lint && npm run build
```

禁止 skip 测试、放宽断言、删测试或用 `|| true` 伪装绿灯。
