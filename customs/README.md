# 过海关 Copy Customs · customs/

知乎黑客松 S3「AI × 出海」主攻作品的实现包。产品文档、PRD、spec、计划、版本账本统一在仓库根 `docs/`，本目录只放代码与运行说明。

- 需求真源：[../docs/PRD.md](../docs/PRD.md)
- 设计 spec：[../docs/specs/2026-12-02-copy-customs-design.md](../docs/specs/2026-12-02-copy-customs-design.md) · [瑞士审校台](../docs/specs/2026-12-02-copy-customs-swiss-desk.md)
- 实现计划：[../docs/plans/2026-12-02-copy-customs-implementation.md](../docs/plans/2026-12-02-copy-customs-implementation.md)
- 版本账本：[../docs/VERSION.md](../docs/VERSION.md)

## 快速开始

```bash
cd customs
npm install
cp .env.example .env.local.test   # Windows: copy .env.example .env.local.test
cp .env.local.test .env.local     # Next 只读 .env.local
npm run dev                       # http://localhost:3000
```

**不配置任何 key 也能完整体验**：首页点演示样本 → `/inspect` 出 `engine=demo` 报告；自己粘贴文案 → `engine=rules` 规则报告。

## 双环境文件约定

| 别名 | 文件 | git |
| --- | --- | --- |
| ENV.Local.Test | `.env.local.test` | ignore |
| ENV.Local.Production | `.env.local.production` | ignore |
| Next 工作副本 | `.env.local` | ignore |

规则：两套环境源文件按需复制成 `.env.local` 再启动；密钥只进本地文件，不进代码、日志与 git。切换环境时必须显式复制，禁止默默连生产。

## 脚本

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 本地开发 |
| `npm run build` | 生产构建 |
| `npm run lint` | ESLint |
| `npm test` | `node:test` + tsx 跑规则引擎 / 样本 / 编排 / 版本守卫用例 |

## 目录

```
src/
├── app/                     # / · /inspect · /mine · api/*
├── components/              # Navbar · home/* · inspect/* · mine/*
└── lib/
    ├── analysis/            # types · signals · inspect · preferences
    ├── data/samples.ts      # 9 条演示样本 + 预烘焙报告
    ├── framework/customs.ts # 海关方法论与 prompt
    ├── llm/client.ts        # OpenAI 兼容客户端（无 key 直接降级）
    ├── zhihu/client.ts      # 依据与热榜，mock / cli 双模
    └── auth/anonymous.ts    # L0 匿名身份（localStorage）
```

## 过程产物

- `design-demos/`：视觉方向探索、审批与打磨记录，属于过程材料，不是需求真源。
- `screenshots/`：验收截图；当前主题截图在 `screenshots/swiss-desk/`。

## 诚实降级

`engine` 只有三种取值，界面与接口一致标注：

| engine | 条件 |
| --- | --- |
| `live` | 配置了 `LLM_API_KEY` 且上游返回可用 JSON |
| `demo` | 点击演示样本且市场 / 平台未改动，返回预烘焙报告 |
| `rules` | 其余情况，由本地规则引擎生成 |

规则层命中的高危雷点不会被 LLM 结论降级为放行；LLM 给出的 `quote` 若不在原文中会被丢弃。

## 登录水位

当前停在 **L0 免登录**：匿名 ID 存 `localStorage`，刷新保持，主路径不要求登录。`/api/auth/*` 仅保留挂钩并如实返回未启用（501），不伪造授权成功。L1 / L2 规划见 [../docs/auth/README.md](../docs/auth/README.md)。
