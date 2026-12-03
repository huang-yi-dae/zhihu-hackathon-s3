# 系统架构

[返回 Wiki 首页](./README.md)

**状态：** 已实现（产品 `0.1.2` / PRD `0.1.0`）

## 应用形态

Next.js 16 App Router 全栈，React 19 + TypeScript + Tailwind 4。当前无数据库：演示样本与预烘焙报告内置在源码，匿名关册存浏览器 `localStorage`。若进入 L1 登录或服务端持久化偏好，再引入 DB 并遵守迁移门禁。

## 实际目录

```
customs/
├── src/app/
│   ├── page.tsx                  # / 今日关口
│   ├── inspect/page.tsx          # /inspect 过关台（server，读 ?sample=）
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
│   ├── inspect/{InspectForm,ReportView,Stamp,SignalScale,EngineBadge,RiskList,RewriteCompare,EvidenceList}.tsx
│   └── mine/GateBookPanel.tsx
└── src/lib/
    ├── version.ts · version.test.ts        # PRODUCT_VERSION 与 package.json 一致性守卫
    ├── analysis/{types,signals,inspect,preferences}.ts (+ *.test.ts)
    ├── data/samples.ts (+ samples.test.ts)
    ├── framework/customs.ts                # 海关方法论与 prompt 构造
    ├── llm/client.ts                       # OpenAI 兼容，无 key 直接返回 null
    ├── zhihu/client.ts                     # 依据与热榜，mock / cli 双模
    └── auth/{anonymous.ts,useGateBook.ts}  # L0 匿名身份，useSyncExternalStore
```

**主交付文档不放在 `customs/docs/`**，统一在仓库根 `docs/`；`customs/` 内保留 `README.md`、`AGENTS.md`，以及 `design-demos/`、`screenshots/` 过程产物。

## 页面与数据流

```
浏览器
  → GET /                 今日关口：fetchHotRisks() + sampleSummaries()
  → /inspect?sample=id    server component 预填样本，key 重建表单
  → POST /api/inspect     inspectCopy(): 规则 → 依据 → LLM → demo/rules
  → 渲染 ReportView       Stamp → SignalScale → RiskList → RewriteCompare → EvidenceList
  → /mine                 useSyncExternalStore 读 localStorage 匿名关册
```

## 关键约定

- 界面与接口一致标注 `engine`：`live` / `demo` / `rules`，详见 [zhihu-and-llm.md](./zhihu-and-llm.md)
- 密钥不上客户端、不进日志；本地用 `.env.local.test` / `.env.local.production` 复制成 `.env.local`
- 登录水位见 [identity-and-auth.md](./identity-and-auth.md)；主路径不依赖登录
- 服务端不信任客户端传来的身份标识；匿名 ID 只是本地标记，不作为凭据

## 与旧三作关系

计划原拟从 `inquiry/` 只读复制工程骨架，但该目录在本仓库中不存在（`zhijian/` 为空目录）。实际按计划指定的同一技术栈从零搭建，其余约定不变。记录见根 [PROGRESS.md](../../PROGRESS.md)。
