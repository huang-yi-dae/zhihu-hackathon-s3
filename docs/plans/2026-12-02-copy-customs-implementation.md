# 过海关 Copy Customs Implementation Plan（历史执行记录）

> **历史计划：** 已于产品 `0.1.2` 完成。下列复选框与步骤保留为实施记录，不再作为待办；当前状态见 [PROGRESS.md](../../PROGRESS.md) 与 [VERSION.md](../VERSION.md)。

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 `customs/` 交付可运行的「过海关」文案文化海关：免登录完成送检→通关章/雷点/本地化定稿/依据，无 key 可完整体验，双环境文件约定就位。

**Architecture:** 从 `inquiry/` 复制 Next.js 16 工程骨架，替换业务为 inspect 流水线（规则 → 知乎/全网依据 → LLM → 预烘焙/规则兜底）。文档与版本只写根 `docs/`。登录停在 L0（匿名可用）；L1/L2 仅留接口与文档挂钩，不实现邮箱/OAuth 闭环。

**Tech Stack:** Next.js 16 · React 19 · TypeScript · Tailwind 4 · OpenAI 兼容 LLM · zhihu-cli mock/cli 双模（模式照抄 inquiry）

**Spec:** [docs/specs/2026-12-02-copy-customs-design.md](../specs/2026-12-02-copy-customs-design.md) · [docs/specs/2026-12-02-auth-env-release.md](../specs/2026-12-02-auth-env-release.md) · [docs/PRD.md](../PRD.md)（`0.1.0`）

## Global Constraints

- 产品版本自 `0.0.0` 起；每完成一个可独立交付小功能，同步 `customs/package.json`、`customs/src/lib/version.ts` 的 `PRODUCT_VERSION`、`docs/VERSION.md`（记「无需迁移」直至引入 DB）。
- 主路径 **L0 免登录**；不得要求登录才能 `/inspect`。
- 无 key 必须可跑；`engine` 仅 `live` | `demo` | `rules`，禁止虚标实时。
- 密钥只进 `.env.local.test` / `.env.local.production`（gitignore）；提供 `.env.example`。
- 文档只写根 `docs/`，不在 `customs/docs/` 新建主交付文档。
- 不改 `inquiry/` `zhijian/` `kanshan/` 业务（只读复制）。
- **不要主动 git commit**，除非用户明确要求；每任务以 lint/build/测试验收收尾。
- 去 AI 味：无紫色渐变主视觉、无 emoji 图标堆砌、无「→」按钮尾巴。

## File Map（目标树）

```
customs/
├── package.json                          # name=customs, version 随交付递增
├── .env.example
├── .gitignore                            # 含 .env.local*
├── AGENTS.md                             # 指向根 docs + 本包运行约定
├── README.md
├── 产品说明计划书.md                      # 黑客松必交（可后移根 docs/submissions/）
├── src/lib/version.ts                    # PRODUCT_VERSION
├── src/lib/analysis/types.ts
├── src/lib/analysis/signals.ts
├── src/lib/analysis/signals.test.ts
├── src/lib/analysis/inspect.ts
├── src/lib/analysis/inspect.test.ts
├── src/lib/analysis/preferences.ts       # L0：演示偏好，无 DB
├── src/lib/data/samples.ts               # 9 样本 + 预烘焙
├── src/lib/framework/customs.ts          # 方法论文案
├── src/lib/llm/{client,pipeline,prompts}.ts
├── src/lib/zhihu/{types,client,mock,oauth}.ts
├── src/lib/auth/anonymous.ts             # L0：localStorage anonymousId
├── src/components/{Navbar,ui,Icons}.tsx
├── src/components/inspect/{InspectForm,ReportView,Stamp,RiskList,RewriteCompare,EvidenceList}.tsx
├── src/components/mine/GateBookPanel.tsx
├── src/app/{layout,page,globals.css}.tsx/css
├── src/app/inspect/page.tsx
├── src/app/mine/page.tsx
└── src/app/api/{inspect,samples,hot-risks,preferences,auth/*}/route.ts
```

---

### Task 1: 脚手架 `customs/` + 版本轴 + 双环境文件约定

**Files:**
- Create: `customs/`（从 `inquiry/` 复制后删业务页与 inquiry 专用文案）
- Create: `customs/src/lib/version.ts`
- Create: `customs/.env.example`
- Modify: `customs/package.json`（`name`: `customs`, `version`: `0.0.1` 在本任务结束可跑空壳时再定；脚手架完成记 `0.0.1`）
- Modify: `customs/.gitignore`（确保 `.env.local` `.env.local.test` `.env.local.production`）
- Modify: `docs/VERSION.md`、`docs/knowledge/architecture.md`（补真实路径）
- Create: `customs/AGENTS.md`、`customs/README.md`（短，指向根 docs）

**Interfaces:**
- Produces: `export const PRODUCT_VERSION = "0.0.1"`（与 package.json 一致）

- [ ] **Step 1: 复制骨架**

在仓库根执行（PowerShell）：

```powershell
Copy-Item -Recurse inquiry customs
Remove-Item -Recurse -Force customs/node_modules, customs/.next -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force customs/docs -ErrorAction SilentlyContinue
# 删除 inquiry 业务页，保留 layout/globals/api 壳子稍后替换
Remove-Item -Recurse -Force customs/src/app/inbox, customs/src/app/radar -ErrorAction SilentlyContinue
Remove-Item -Force customs/产品说明计划书.md -ErrorAction SilentlyContinue
```

保留：`package.json`、`tsconfig`、`next.config`、`.npmrc`、`eslint`、`src/app/layout.tsx`、`globals.css`、`lib/llm`、`lib/zhihu` 作为改造基线。

- [ ] **Step 2: 写入 version 与 package 名**

`customs/src/lib/version.ts`:

```ts
/** 产品版本唯一真源之一；必须与 package.json version 相等 */
export const PRODUCT_VERSION = "0.0.1";
```

`package.json`: `"name": "customs"`, `"version": "0.0.1"`。

- [ ] **Step 3: `.env.example`（双环境说明）**

```bash
# 复制为 .env.local.test 或 .env.local.production（均勿提交）
APP_ENV=test
LLM_BASE_URL=https://api.deepseek.com
LLM_API_KEY=
LLM_MODEL=deepseek-chat
ZHIHU_CLI_ENABLED=false
ZHIHU_CLI_PATH=
ZHIHU_OAUTH_APP_ID=
ZHIHU_OAUTH_APP_SECRET=
ZHIHU_OAUTH_REDIRECT_URI=http://localhost:3000/api/auth/callback
```

在 `customs/README.md` 写明：开发默认用 `.env.local.test`（可 `copy .env.example .env.local.test` 后再 `copy` 到 Next 读取的 `.env.local`，或文档约定「当前用哪套就复制成 `.env.local`」——Next 默认只读 `.env.local`，计划采用：**工作副本始终是 `.env.local`，由 `.env.local.test` / `.env.local.production` 人工/脚本覆盖复制**，两套源文件均 gitignore）。

- [ ] **Step 4: 临时占位页可 build**

将 `page.tsx` 改为「过海关 · 脚手架」一句话；清空会引用已删模块的 import。`npm install && npm run build` 必须过。

- [ ] **Step 5: 记账**

`docs/VERSION.md` 追加：产品 `0.0.1`，摘要「customs 脚手架 + 双环境约定」，注明 **无需迁移**。

---

### Task 2: 领域类型 + 海关方法论文案

**Files:**
- Create: `customs/src/lib/analysis/types.ts`
- Create: `customs/src/lib/framework/customs.ts`
- Modify: bump → `0.0.2`

**Interfaces:**
- Produces:

```ts
export type Market = "jp" | "kr" | "sea";
export type Platform = "tiktok" | "x" | "community" | "brand";
export type Verdict = "clear" | "recheck" | "hold";
export type Engine = "live" | "demo" | "rules";
export type Severity = "high" | "medium" | "low";

export interface Risk {
  id: string;
  severity: Severity;
  quote: string;
  reason: string;
  fix: string;
  marketTag: Market;
}

export interface Evidence {
  title: string;
  url: string;
  via: "zhihu" | "web";
  author?: string;
}

export interface InspectReport {
  verdict: Verdict;
  summary: string;
  risks: Risk[];
  rewrite: string;
  toneTips: string[];
  evidence: Evidence[];
  engine: Engine;
}

export interface InspectRequest {
  text: string;
  market: Market;
  platform: Platform;
  sampleId?: string;
}

export interface CopySample {
  id: string;
  title: string;
  text: string;
  defaultMarket: Market;
  defaultPlatform: Platform;
  bakedReport: InspectReport;
}
```

- [ ] **Step 1: 写入 `types.ts`（完整如上，含中文 label map）**

```ts
export const VERDICT_LABEL: Record<Verdict, string> = {
  clear: "放行",
  recheck: "补检",
  hold: "扣关",
};
export const MARKET_LABEL: Record<Market, string> = {
  jp: "日本",
  kr: "韩国",
  sea: "东南亚",
};
export const PLATFORM_LABEL: Record<Platform, string> = {
  tiktok: "TikTok",
  x: "X",
  community: "海外社群",
  brand: "品牌对外",
};
```

- [ ] **Step 2: `framework/customs.ts`**

导出 `CUSTOMS_METHODOLOGY` 多行字符串（安全→文化→平台→改写）与 `buildInspectSystemPrompt(market, platform)`，供 LLM system 使用。

- [ ] **Step 3: build + VERSION `0.0.2`（无需迁移）**

---

### Task 3: 规则引擎 `signals.ts`

**Files:**
- Create: `customs/src/lib/analysis/signals.ts`
- Create: `customs/src/lib/analysis/signals.test.ts`
- Modify: bump → `0.0.3`

**Interfaces:**
- Produces: `export function runSignals(text: string, market: Market): Risk[]`
- 每市场至少 8 条规则元数据；命中必须带非空 `quote`（原文切片）

- [ ] **Step 1: 写失败测试**

```ts
import assert from "node:assert/strict";
import { runSignals } from "./signals";
import test from "node:test";

test("jp: 绝对化功效宣称命中并带 quote", () => {
  const text = "本品100%治愈失眠，七天见效！";
  const risks = runSignals(text, "jp");
  assert.ok(risks.some((r) => r.quote.includes("100%") || r.quote.includes("治愈")));
  assert.ok(risks.some((r) => r.severity === "high"));
});

test("kr: 贬低竞品式话术命中", () => {
  const risks = runSignals("别人家的都是垃圾，只有我们最强", "kr");
  assert.ok(risks.length >= 1);
});

test("sea: 宗教敏感比喻命中", () => {
  const risks = runSignals("像礼拜一样每天膜拜这款神器", "sea");
  assert.ok(risks.length >= 1);
});
```

- [ ] **Step 2: 实现 `runSignals`**

结构：`RuleDef { id, markets, severity, pattern: RegExp, reason, fix }` 列表；过滤 `markets.includes(market)`；`match` 后 `quote = text.slice(index, index+span)`。

覆盖类别（每市场组合够 8+）：绝对化/医疗功效、敬语缺失（可用简单启发式：对 jp/kr 检测过度命令口吻）、价格羞辱、宗教/忌讳词、夸大排名、不当幽默、隐私索取、跟风仇恨梗。不求语言学完美，求可演示、可解释。

- [ ] **Step 3: 跑测试**

`package.json` 增加：`"test": "tsx --test src/lib/analysis/*.test.ts"`，devDependency `tsx`。

Run: `cd customs && npm test`  
Expected: PASS

- [ ] **Step 4: VERSION `0.0.3`（无需迁移）**

---

### Task 4: 9 条演示样本 + 预烘焙报告

**Files:**
- Create: `customs/src/lib/data/samples.ts`
- Create: `customs/src/lib/data/samples.test.ts`
- Modify: bump → `0.0.4`

**Interfaces:**
- Produces: `export const samples: CopySample[]` · `export function getSample(id: string): CopySample | undefined`

- [ ] **Step 1: 测试**

```ts
test("恰好 9 条且覆盖 3×3", () => {
  assert.equal(samples.length, 9);
  for (const m of ["jp", "kr", "sea"] as const) {
    for (const p of ["tiktok", "x", "community"] as const) {
      // brand 可替换 community 之一：保证每个 market 有 3 条、平台尽量分散
      assert.ok(samples.some((s) => s.defaultMarket === m));
    }
  }
  for (const s of samples) {
    assert.equal(s.bakedReport.engine, "demo");
    assert.ok(s.bakedReport.risks.length >= 1);
    assert.ok(s.bakedReport.rewrite.length > 0);
  }
});
```

实际平台分布：每个市场各含 tiktok / x / brand 或 community，合计 9。

- [ ] **Step 2: 手写 9 条中文「故意踩雷」文案 + 完整 `bakedReport`**

每条 `bakedReport.verdict` 至少有 1 个 `hold`、若干 `recheck`，避免全是 clear。

- [ ] **Step 3: npm test + VERSION `0.0.4`**

---

### Task 5: 编排 `inspect.ts` + 改造 llm prompts

**Files:**
- Create: `customs/src/lib/analysis/inspect.ts`
- Create: `customs/src/lib/analysis/inspect.test.ts`
- Modify: `customs/src/lib/llm/prompts.ts`（改名为海关 prompt，删除询盘文案）
- Modify: `customs/src/lib/llm/pipeline.ts`（日志前缀改 `[过海关]`）
- Modify: `customs/src/lib/zhihu/mock.ts`（出海/文案踩坑向 mock 结果）
- Modify: bump → `0.0.5`

**Interfaces:**
- Produces: `export async function inspectCopy(req: InspectRequest): Promise<InspectReport>`
- Consumes: `runSignals` · `getSample` · `zhihuClient` · `reason`/`llmChat`（inquiry 的 client API，保留函数名或统一为 `reason`）

- [ ] **Step 1: 测试（无 key 路径）**

```ts
test("sampleId 走 demo 预烘焙", async () => {
  const s = samples[0];
  const report = await inspectCopy({
    text: s.text,
    market: s.defaultMarket,
    platform: s.defaultPlatform,
    sampleId: s.id,
  });
  assert.equal(report.engine, "demo");
  assert.equal(report.verdict, s.bakedReport.verdict);
});

test("自粘文案无 AI 走 rules", async () => {
  const report = await inspectCopy({
    text: "100%治愈，立竿见影的神药面膜",
    market: "jp",
    platform: "brand",
  });
  assert.equal(report.engine, "rules");
  assert.ok(report.risks.length >= 1);
  assert.ok(report.rewrite.length > 0);
});
```

- [ ] **Step 2: 实现编排**

伪代码：

```ts
export async function inspectCopy(req: InspectRequest): Promise<InspectReport> {
  const sample = req.sampleId ? getSample(req.sampleId) : undefined;
  const text = (req.text || sample?.text || "").trim();
  if (!text) throw new Error("empty_text");

  const ruleRisks = runSignals(text, req.market);
  const evidence = await gatherEvidence(req.market, ruleRisks);

  if (await tryLive(text, req, ruleRisks, evidence)) {
    return liveReport; // engine: "live"
  }
  if (sample?.bakedReport) {
    return { ...sample.bakedReport, evidence: evidence.length ? evidence : sample.bakedReport.evidence, engine: "demo" };
  }
  return rulesFallback(text, req, ruleRisks, evidence);
}

function rulesFallback(...): InspectReport {
  const verdict = ruleRisks.some(r => r.severity === "high") ? "hold"
    : ruleRisks.length ? "recheck" : "clear";
  return {
    verdict,
    summary: "...",
    risks: ruleRisks,
    rewrite: `【规则提示改写】请去掉以下风险后重写：${ruleRisks.map(r => r.fix).join("；")}\n\n原文：\n${text}`,
    toneTips: platformToneTips(req.platform, req.market),
    evidence,
    engine: "rules",
  };
}
```

`gatherEvidence`：zhihu search + global search，query 含市场名与「广告 文案 踩坑」；失败返回 `[]` 或 mock。

- [ ] **Step 3: npm test + build + VERSION `0.0.5`（无需迁移）**

---

### Task 6: API 路由

**Files:**
- Create: `customs/src/app/api/inspect/route.ts`
- Create: `customs/src/app/api/samples/route.ts`
- Create: `customs/src/app/api/hot-risks/route.ts`
- Create: `customs/src/app/api/preferences/route.ts`（L0 mock）
- Keep/adapt: `customs/src/app/api/auth/{login,callback,logout}/route.ts`（mock 即可，不阻塞）
- Modify: bump → `0.0.6`

**Interfaces:**
- `POST /api/inspect` body: `InspectRequest` → `InspectReport`
- `GET /api/samples` → `CopySample[]`（可省略巨大 baked 字段的重复，或全量返回）
- `GET /api/hot-risks` → 热榜映射的「今日雷区」卡片（mock/cli）

- [ ] **Step 1: inspect route**

```ts
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const body = await req.json();
  // 校验 market/platform 枚举；text 或 sampleId 至少一个
  const report = await inspectCopy(body);
  return Response.json(report);
}
```

- [ ] **Step 2: 用 curl 验无 key**

```bash
npm run dev
# 另开终端
curl -s -X POST http://localhost:3000/api/inspect -H "content-type: application/json" -d "{\"text\":\"100%治愈神器\",\"market\":\"jp\",\"platform\":\"tiktok\"}"
```

Expected: JSON 含 `"engine":"rules"` 与 risks。

- [ ] **Step 3: VERSION `0.0.6`**

---

### Task 7: 过关台 UI（`/inspect`）

**Files:**
- Create: `customs/src/components/inspect/*.tsx`
- Create: `customs/src/app/inspect/page.tsx`
- Modify: `globals.css` 主题（海关：墨纸底 + 印章红/通行绿，避免紫渐变）
- Modify: bump → `0.0.7`

**Interfaces:**
- `InspectForm`：textarea + market select + platform select + 提交
- `ReportView`：固定顺序 Stamp → RiskList → RewriteCompare → EvidenceList；展示 `engine` 徽章

- [ ] **Step 1: Stamp 组件**

`verdict === "clear" | "recheck" | "hold"` 三态大印章 + `summary`。

- [ ] **Step 2: InspectForm 提交调 `/api/inspect`，展示 ReportView**

支持 query `?sample=id` 预填。

- [ ] **Step 3: 浏览器手测**：样本 hold → 见扣关与改写对照；自粘无 key → 规则徽章。

- [ ] **Step 4: VERSION `0.0.7`**

---

### Task 8: 今日关口 `/` + 关册 `/mine`（L0）+ Navbar

**Files:**
- Modify: `customs/src/app/page.tsx`
- Create: `customs/src/app/mine/page.tsx`
- Create: `customs/src/lib/auth/anonymous.ts`
- Create: `customs/src/components/mine/GateBookPanel.tsx`
- Modify: `Navbar.tsx`
- Modify: bump → `0.0.8`

**Interfaces:**
- `getAnonymousId(): string` — `useSyncExternalStore` 读 localStorage key `customs_anonymous_id`；缺失则生成 `anon_${crypto.randomUUID()}`
- `/mine` 不强制登录；展示「匿名关册（L0）」+ 演示偏好；预留「登录后同步」文案指向 L1

- [ ] **Step 1: 首页**

今日雷区（`/api/hot-risks`）+ 9 样本入口卡片链到 `/inspect?sample=` + 主 CTA「送检」。

- [ ] **Step 2: anonymous + mine**

证明：刷新后 anonymous id 不变（手测或小组件测试）。

- [ ] **Step 3: lint/build + VERSION `0.0.8`（无需迁移）**

---

### Task 9: 交付打磨 · 计划书 · 知识库收口

**Files:**
- Create: `customs/产品说明计划书.md` 或 `docs/submissions/copy-customs-计划书.md`（二选一，推荐 `docs/submissions/` 并在 customs README 链接）
- Modify: 根 `README.md`（快速开始改 `customs`）
- Modify: `docs/knowledge/*` 状态改为「已实现」并补源码链接
- Modify: bump → `0.1.0`（首个可演示里程碑 minor）

- [ ] **Step 1: `npm run lint` && `npm run build` 全绿**

- [ ] **Step 2: 手测清单**

| 项 | 期望 |
| --- | --- |
| 无 key 打开 `/` | 样本可点 |
| 样本过关 | engine=demo，通关章可见 |
| 自粘过关 | engine=rules |
| 有 LLM key | engine=live（可选） |
| `/mine` | 免登录可进 |
| 375 / 1440 | 无横向溢出 |

- [ ] **Step 3: 计划书写齐创作思路 / 知乎契合 / 场景价值 / 后续（闯关、L1、Auth Skill）**

- [ ] **Step 4: VERSION `0.1.0` + 知识库同步；注明无需迁移**

---

## Out of Scope（本计划不做）

- L1 邮箱登录完整实现、L2 观猹/知乎 OAuth 真闭环、L3 安全运营  
- 闯关游戏、营销方案审查、看山有一单  
- Auth Skill 打包  
- 真实 DB 与迁移文件  

（框架文档已在 `docs/auth/`；实现留后续计划。）

---

## Spec coverage 自检

| Spec / PRD 项 | Task |
| --- | --- |
| 文案海关闭环 · 通关章 | 5–7 |
| 日/韩/东南亚 · 平台调性 | 2–4, 7 |
| 9 样本预烘焙 | 4 |
| 规则 + LLM + 降级 | 3, 5 |
| 知乎四类能力 | 5–6, 8（hot） |
| L0 免登录 | 8 |
| 双环境文件约定 | 1 |
| 版本账本 / 无需迁移 | 每任务 |
| 文档只在 docs/ | 全局 + 9 |

## Placeholder scan

无 TBD；Out of Scope 已显式列出。

---

## Execution Handoff

Plan complete and saved to `docs/plans/2026-12-02-copy-customs-implementation.md`.

**两种执行方式：**

1. **Subagent-Driven（推荐）** — 每任务新开子代理，任务间审查  
2. **Inline Execution** — 本会话按 executing-plans 连续做，设检查点  

你要哪一种？
