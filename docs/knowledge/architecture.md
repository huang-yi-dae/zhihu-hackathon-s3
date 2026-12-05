# 系统架构

[返回 Wiki 首页](./README.md)

**状态：** 产品 `0.3.2` / PRD `0.1.5` 已部署；首页聚焦日本 × TikTok，公网实时样本已验证中文审校稿、日文定稿、可信度与证据 ID，知乎 OAuth 真实联调已通过

## 应用形态

Next.js 16 App Router 全栈，React 19 + TypeScript + Tailwind 4。当前无数据库：演示样本与预烘焙报告内置在源码，匿名关册存浏览器 `localStorage`。若进入 L1 登录或服务端持久化偏好，再引入 DB 并遵守迁移门禁。

## 实际目录

```
customs/
├── Dockerfile · .dockerignore · cloudbaserc.json
├── scripts/prepare-cloudrun-staging.mjs
├── src/app/
│   ├── page.tsx                  # / 今日关口
│   ├── inspect/page.tsx          # /inspect 过关台（server，读 ?sample= / ?entry=）
│   ├── mine/page.tsx             # /mine 我的关册
│   ├── layout.tsx · globals.css  # 瑞士审校台：近白底 + 严格栅格 + 朱红审校标记
│   └── api/
│       ├── inspect/route.ts      # POST → InspectReport
│       ├── samples/route.ts      # GET  → CopySample[]
│       ├── hot-risks/route.ts    # GET  → 今日雷区
│       ├── preferences/route.ts  # GET/POST → L0 mock，无服务端持久化
│       └── auth/{login,callback,me,logout}/route.ts # 知乎 OAuth + 本站签名会话
├── src/components/
│   ├── Navbar.tsx
│   ├── home/{ReviewDesk,EditorialFlow}.tsx
│   ├── inspect/{InspectForm,ReportView,ReinspectBar,Stamp,SignalScale,EngineBadge,RiskList,RewriteCompare,EvidenceList}.tsx
│   └── mine/GateBookPanel.tsx
└── src/lib/
    ├── version.ts · version.test.ts        # PRODUCT_VERSION 与 package.json 一致性守卫
    ├── analysis/{types,signals,inspect,report,facts,preferences}.ts (+ *.test.ts)
    ├── data/samples.ts (+ samples.test.ts)
    ├── framework/customs.ts                # 海关方法论与 prompt 构造
    ├── llm/client.ts                       # OpenAI 兼容，无 key 直接返回 null
    ├── zhihu/client.ts                     # 知乎开放平台搜索 + 热榜 mock，失败降级
    └── auth/
        ├── anonymous.ts,useGateBook.ts      # L0 匿名身份，useSyncExternalStore
        ├── AuthProvider.tsx,auth-feedback.ts # 客户端登录态 / 退出 / 结果提示与参数清理
        ├── config.ts,session.ts,validation.ts # OAuth 配置、state / 会话签名与共享校验
        ├── rate-limit.ts                   # 认证端点进程内固定窗口限流
        └── zhihu-oauth.ts                  # 服务端换 Token 与用户拉取
```

**主交付文档不放在 `customs/docs/`**，统一在仓库根 `docs/`；`customs/` 内保留 `README.md`、`AGENTS.md`，以及 `design-demos/`、`screenshots/` 过程产物。

## 页面与数据流

```
浏览器
  → GET /                 今日关口：fetchHotRisks() + sampleSummaries()
  → /inspect?sample=id    server component 预填样本并自动送检；?entry=id 从本机关册回看
  → POST /api/inspect     inspectCopy(): 规则 → 依据 → LLM → demo/rules
  → 渲染 ReportView       Stamp → 整体置信度 → SignalScale → RiskList → RewriteCompare（日本三栏）→ EvidenceList → ReinspectBar
  → /mine                 useSyncExternalStore 读 localStorage 匿名关册与上次口径；AuthProvider 显示知乎登录态
  → /api/auth/login       写签名 state Cookie 并 302 到知乎
  → /api/auth/callback    校验 state → 换 Token → 拉用户 → 写 customs_session
  → /api/auth/me          no-store 返回本站会话用户
  → /api/auth/logout      只清除本站会话 Cookie
```

## 关键约定

- 报告 `engine` 为 `live` / `demo` / `rules`，界面统一显示「实时审校 / 演示报告 / 规则判定」；依据另有 `evidenceSource`，详见 [zhihu-and-llm.md](./zhihu-and-llm.md)
- 证据 id 同时用于 LLM 引用白名单与报告内锚点；风险置信度和整体置信度只作人工复核辅助
- demo 必须通过样本存在性、市场 / 平台与归一化文本一致性校验；实时改写含无依据事实时整份降级
- 前端用请求序号作废旧响应；报告保存提交时文案与口径，当前输入变化时标记过期；等待期不抢用户视口
- 密钥不上客户端、不进日志；本地用 `.env.local.test` / `.env.local.production` 复制成 `.env.local`；线上 `LLM_API_KEY` / `ZHIHU_ACCESS_SECRET` / `ZHIHU_OAUTH_*` / 可选 `AUTH_SESSION_SECRET` 仅通过环境变量注入
- 知乎 OAuth 与搜索凭证分离：`ZHIHU_ACCESS_SECRET` 禁止复用于 OAuth 或会话签名；state 与 session 使用域分离 HMAC 密钥
- OAuth state 是浏览器绑定、10 分钟短时有效、回调后由浏览器删除的签名 Cookie，不是服务端原子消费；防重放主要依赖知乎授权码一次性与 state 校验
- `/api/auth/login` 与 `/api/auth/callback` 各按 IP 做 20 次/分钟进程内基础限流；`/api/auth/logout` 有 `Origin` 时校验同源并考虑转发 Host / Proto
- 登录水位见 [identity-and-auth.md](./identity-and-auth.md)；主路径不依赖登录
- 服务端不信任客户端传来的身份标识；匿名 ID 只是本地标记，不作为凭据
- `/api/inspect` 服务端限制 2000 字，并按转发 IP 做 20 次/分钟基础限流；前端限制不视为安全边界

## 部署形态

CloudBase CloudRun（环境 `dae`，服务 `copy-customs`）使用 Next.js standalone 多阶段 Docker 镜像。容器监听 `3000`，规格为 `0.5 CPU / 1 GB / MinNum=0 / MaxNum=1`，公网地址为 `https://copy-customs-312944-12-1361113379.sh.run.tcloudbase.com`。公网当前为产品 `0.3.2`；知乎 OAuth 真实授权、刷新保持、退出清除与重新登录均已通过。0.3.2 首页减负为“一个主张、一个主动作、三个日本案例”，实时样本已验证中文审校稿、日文定稿、可信度与证据 ID。

第三方 LLM 密钥只通过 CloudRun 环境变量注入；代码、镜像和归档包不包含密钥。无密钥时仍以 `demo` / `rules` 完整体验。

## 与旧三作关系

计划原拟从 `inquiry/` 只读复制工程骨架，但该目录在本仓库中不存在（`zhijian/` 为空目录）。实际按计划指定的同一技术栈从零搭建，其余约定不变。记录见根 [PROGRESS.md](../../PROGRESS.md)。
