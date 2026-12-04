# 系统架构

[返回 Wiki 首页](./README.md)

**状态：** 已实现并部署（产品 `0.1.9` / PRD `0.1.3`）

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
│       └── auth/{login,callback,logout}/route.ts  # L1/L2 挂钩，如实返回 501
├── src/components/
│   ├── Navbar.tsx
│   ├── home/{ReviewDesk,EditorialFlow}.tsx
│   ├── inspect/{InspectForm,ReportView,ReinspectBar,Stamp,SignalScale,EngineBadge,RiskList,RewriteCompare,EvidenceList}.tsx
│   └── mine/GateBookPanel.tsx
└── src/lib/
    ├── version.ts · version.test.ts        # PRODUCT_VERSION 与 package.json 一致性守卫
    ├── analysis/{types,signals,inspect,preferences}.ts (+ *.test.ts)
    ├── data/samples.ts (+ samples.test.ts)
    ├── framework/customs.ts                # 海关方法论与 prompt 构造
    ├── llm/client.ts                       # OpenAI 兼容，无 key 直接返回 null
    ├── zhihu/client.ts                     # 知乎开放平台搜索 + 热榜 mock，失败降级
    └── auth/{anonymous.ts,useGateBook.ts}  # L0 匿名身份，useSyncExternalStore
```

**主交付文档不放在 `customs/docs/`**，统一在仓库根 `docs/`；`customs/` 内保留 `README.md`、`AGENTS.md`，以及 `design-demos/`、`screenshots/` 过程产物。

## 页面与数据流

```
浏览器
  → GET /                 今日关口：fetchHotRisks() + sampleSummaries()
  → /inspect?sample=id    server component 预填样本并自动送检；?entry=id 从本机关册回看
  → POST /api/inspect     inspectCopy(): 规则 → 依据 → LLM → demo/rules
  → 渲染 ReportView       Stamp → SignalScale → RiskList → RewriteCompare → EvidenceList → ReinspectBar
  → /mine                 useSyncExternalStore 读 localStorage 匿名关册与上次口径
```

## 关键约定

- 报告 `engine` 为 `live` / `demo` / `rules`，界面统一显示「实时审校 / 演示报告 / 规则判定」；依据另有 `evidenceSource`，详见 [zhihu-and-llm.md](./zhihu-and-llm.md)
- 前端用请求序号作废旧响应；报告保存提交时文案与口径，当前输入变化时标记过期；等待期不抢用户视口
- 密钥不上客户端、不进日志；本地用 `.env.local.test` / `.env.local.production` 复制成 `.env.local`；线上 `LLM_API_KEY` / `ZHIHU_ACCESS_SECRET` 仅通过 CloudRun 环境变量注入
- 登录水位见 [identity-and-auth.md](./identity-and-auth.md)；主路径不依赖登录
- 服务端不信任客户端传来的身份标识；匿名 ID 只是本地标记，不作为凭据
- `/api/inspect` 服务端限制 2000 字，并按转发 IP 做 20 次/分钟基础限流；前端限制不视为安全边界

## 部署形态

当前部署在 CloudBase CloudRun（环境 `dae`，服务 `copy-customs`），使用 Next.js standalone 多阶段 Docker 镜像。容器监听 `3000`，规格为 `0.5 CPU / 1 GB / MinNum=0 / MaxNum=1`，公网地址为 `https://copy-customs-312944-12-1361113379.sh.run.tcloudbase.com`。

第三方 LLM 密钥只通过 CloudRun 环境变量注入；代码、镜像和归档包不包含密钥。无密钥时仍以 `demo` / `rules` 完整体验。

## 与旧三作关系

计划原拟从 `inquiry/` 只读复制工程骨架，但该目录在本仓库中不存在（`zhijian/` 为空目录）。实际按计划指定的同一技术栈从零搭建，其余约定不变。记录见根 [PROGRESS.md](../../PROGRESS.md)。
