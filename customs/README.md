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

**不配置任何 key 也能完整体验**：首页点演示样本 → `/inspect` 出 `engine=demo` 报告；自己粘贴文案 → `engine=rules` 规则报告。产品 `0.3.2` 起，首页聚焦日本 × TikTok；报告展示稳定证据锚点、风险 / 整体可信度与安全事实校验，日本样本额外提供日文定稿。

如需知乎登录，在本地环境文件配置 `ZHIHU_OAUTH_APP_ID`、`ZHIHU_OAUTH_APP_SECRET`、`ZHIHU_OAUTH_REDIRECT_URI`；可选 `AUTH_SESSION_SECRET`。未配置时点击「知乎登录」会回到首页并显示 `not_configured`，不影响免登录主路径。

## 双环境文件约定

| 别名 | 文件 | git |
| --- | --- | --- |
| ENV.Local.Test | `.env.local.test` | ignore |
| ENV.Local.Production | `.env.local.production` | ignore |
| Next 工作副本 | `.env.local` | ignore |

规则：两套环境源文件按需复制成 `.env.local` 再启动；密钥只进本地文件或 CloudRun 环境变量，不进代码、日志与 git。切换环境时必须显式复制，禁止默默连生产。

## 脚本

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 本地开发 |
| `npm run build` | 生产构建 |
| `npm start` | 生产服务启动（standalone） |
| `npm run lint` | ESLint |
| `npm run prepare:cloudrun` | 生成不含 `.env*` 的安全 CloudRun staging 目录 |
| `npm run deploy:cloudrun` | 从安全 staging 目录部署 CloudRun |
| `npm test` | `node:test` + tsx 跑规则引擎 / 报告归一化与置信度 / 事实校验 / 样本 / 编排 / prompt / 知乎客户端 / 组件 / OAuth 配置与会话 / auth 路由 / inspect API / 版本守卫用例（160 项） |

## 目录

```
src/
├── app/                     # / · /inspect · /mine · api/*
├── components/              # Navbar · home/* · inspect/* · mine/*
└── lib/
    ├── analysis/            # types · signals · inspect · preferences
    ├── data/samples.ts      # 10 条演示样本 + 预烘焙报告（含 1 条放行示例）
    ├── framework/customs.ts # 海关方法论与 prompt
    ├── llm/client.ts        # OpenAI 兼容客户端（无 key 直接降级）
    ├── zhihu/client.ts      # 知乎开放平台搜索 + 热榜 mock，失败降级
    └── auth/
        ├── anonymous.ts     # L0 匿名身份与三键 localStorage
        ├── AuthProvider.tsx # 客户端登录态 / 退出 /  auth 结果提示
        ├── config.ts        # 知乎 OAuth 配置与授权 URL
        ├── session.ts       # state 与本站会话签名 Cookie
        └── zhihu-oauth.ts   # 服务端换 Token 与拉取知乎用户
```

## 过程产物

- `design-demos/`：视觉方向探索、审批与打磨记录，属于过程材料，不是需求真源。
- `screenshots/`：验收截图；当前主题截图在 `screenshots/swiss-desk/`。

## 诚实降级

`engine` 只有三种取值，界面与接口一致标注：

| engine | 条件 |
| --- | --- |
| `live` | 配置了 `LLM_API_KEY` 且上游返回可用 JSON；界面显示「实时审校」 |
| `demo` | 样本存在且市场 / 平台 / 归一化文本均一致，返回预烘焙报告；界面显示「演示报告」 |
| `rules` | 其余情况，由本地规则引擎生成；界面显示「规则判定」 |

规则层命中的高危雷点不会被 LLM 结论降级为放行；同一 `quote` 合并时规则字段优先且严重度取更高值；LLM 给出的 `quote` 若不在原文中会被丢弃，伪造证据 id 会被过滤，新增无依据事实的改写会整份降级。

## CloudBase CloudRun 部署

- 环境：`dae-d3g1pq9igc83322ae`（上海）
- 服务：`copy-customs`
- 公网地址：https://copy-customs-312944-12-1361113379.sh.run.tcloudbase.com
- 运行方式：Next.js `output: "standalone"` + 多阶段 Dockerfile，Node.js 22
- 容器端口：`3000`，监听 `0.0.0.0`
- 资源规格：`0.5 CPU / 1 GB / MinNum=0 / MaxNum=1`

第三方 LLM 密钥只通过 CloudRun 环境变量 `LLM_API_KEY` 注入；知乎搜索凭证只通过 `ZHIHU_ACCESS_SECRET` 注入。知乎 OAuth 使用独立的 `ZHIHU_OAUTH_APP_ID` / `ZHIHU_OAUTH_APP_SECRET` / `ZHIHU_OAUTH_REDIRECT_URI`，可选 `AUTH_SESSION_SECRET`；这些值均不进入代码、镜像或 ZIP。未配置 LLM 时自动使用 `demo` / `rules`；知乎/全网搜索按来源独立降级到 mock。本地环境文件 `.env.local.test` 与 `.env.local.production` 均被 gitignore，按需复制为 `.env.local` 后启动。

部署时必须从安全 staging 目录上传，避免 CloudBase CLI 把本地 `.env*` 打进源码 ZIP：

```bash
npm run prepare:cloudrun
npm run deploy:cloudrun
```

## 登录水位

当前为 **L0 免登录主路径 + 知乎 L2 可选登录**（能力始于产品 `0.2.0`，当前产品 `0.3.2`）：匿名 ID、关册与偏好仍存 `localStorage`，刷新保持，不上传服务端。知乎 OAuth 已实现授权、浏览器绑定且 10 分钟有效的签名 state、换 Token、用户拉取、7 天签名 HttpOnly 会话、`/api/auth/me`、同源校验 `logout`，以及登录 / 回调各 20 次/分钟基础 IP 限流；state 不是服务端原子消费，防重放主要依赖知乎授权码一次性与 state 校验。Navbar 与关册身份卡会显示登录态，但不谎称关册云同步。真实知乎授权、刷新保持、退出清除与重新登录均已通过；L1 邮箱登录与观猹未实现。详见 [../docs/auth/README.md](../docs/auth/README.md)。
