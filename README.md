# 知乎黑客松 S3 · 湾区共创季

> ZHIHU HACKATHON · SEASON 03（2026 · 粤港澳大湾区）

## 文档与知识库（先读）

主交付文档**只**在根目录 [`docs/`](./docs/README.md)（对照 Gradus 约定）：

| 入口 | 说明 |
| --- | --- |
| [docs/PRD.md](./docs/PRD.md) | 当前需求真源（PRD `0.2.0`） |
| [docs/VERSION.md](./docs/VERSION.md) | 产品版本（`0.4.0`）+ PRD 版本账本 |
| [docs/submissions/copy-customs-计划书.md](./docs/submissions/copy-customs-计划书.md) | 黑客松产品说明计划书 |
| [docs/submissions/2026-12-05-初审提交材料.md](./docs/submissions/2026-12-05-初审提交材料.md) | 初审字段、知乎场景价值、封面与 Icon |
| [docs/specs/](./docs/specs/) | 设计 / 技术 spec |
| [docs/knowledge/](./docs/knowledge/README.md) | 项目 Wiki |
| [AGENTS.md](./AGENTS.md) | Agent 规则（含知识库与版本强制约定） |

## 参赛作品

> 官方规则：**每队限提交 1 个作品**。当前主攻已切换为「过海关」；旧三作为工程资产 / 备选，默认不提交。

| 作品 | 赛道 | 状态 | 一句话 |
| --- | --- | --- | --- |
| **过海关 Copy Customs** | AI × 出海 | **主攻（产品 `0.4.0`，可运行）** | 日本优先文案审校——通关章 · 雷点 · 证据可信度 · 中日定稿 |
| 询盘医生 | AI × 出海 | 资产（目录未入库） | 外贸询盘 AI 首诊台 |
| 知辨 | AI × 知识与探索 | 资产（目录未入库） | 观点光谱 · 思辨仪器 |
| 看山伴侣 | AI × 陪伴与交互 | 资产（目录未入库） | 刘看山桌面陪伴 Agent |

**过海关**：方案一文案诊断台；市场日/韩/东南亚；平台 TikTok / X / 社群 / 品牌对外。闯关与「看山有一单」仅后续/备选。实现目录 `customs/`：Next.js 16 + React 19 + TS + Tailwind 4；**无 key 可完整体验**；engine 三态（`live` / `demo` / `rules`）诚实标注。

提交用计划书：[docs/submissions/copy-customs-计划书.md](./docs/submissions/copy-customs-计划书.md)

### 目录结构

```
zhihu-hackathon-s3/
├── docs/                     # 唯一主交付文档根（PRD / spec / Wiki / 版本账本 / 计划书）
├── AGENTS.md                 # Agent + 知识库 + 版本规则
├── customs/                  # 过海关（主交付实现）
├── PROGRESS.md               # 实现进度
└── README.md
```

### 快速开始

```bash
cd customs
npm install
cp .env.example .env.local.test   # Windows: copy .env.example .env.local.test
cp .env.local.test .env.local     # Windows: copy .env.local.test .env.local
npm run dev                   # http://localhost:3000
```

无需任何 API key：首页点演示样本 → `/inspect` 出 `engine=demo` 报告；自己粘贴文案 → `engine=rules` 规则报告。

验收命令：

```bash
cd customs && npm test && npm run lint && npm run build
```

产品与实现进度以 [`docs/VERSION.md`](./docs/VERSION.md)、[`docs/PRD.md`](./docs/PRD.md) 与 [`PROGRESS.md`](./PROGRESS.md) 为准。

## 赛事关键信息

| 项目 | 内容 |
| --- | --- |
| 赛季 | S3 · 湾区共创季（2026） |
| 地点 | 粤港澳大湾区（决赛：深圳） |
| 总奖金池 | ¥120,000 |
| 三条赛道 | AI × 知识与探索 / AI × 陪伴与交互 / AI × 出海 |
| 评分权重 | AI 场景价值 40% · 创新度 25% · 完成度 25% · 产品体验 10% |

## 时间线

| 阶段 | 时间 |
| --- | --- |
| 报名组队 | 11.05 — 12.04 |
| 作品提交 | 12.05 10:00 — 12.07 10:00 |
| 作品评审 | 12.07 — 12.11（前 15 名进决赛） |
| 决赛路演 | 12.19（深圳） |

## 官方资源

- 赛事官网：https://hackathon-s3.event.zhihu.com/
- 报名入口：https://www.zhihu.com/hackathon/register?activity_code=zhihu_hackathon_2026_p3
- 技术指南（必读）：https://rcnmkynuc7as.feishu.cn/wiki/WrJswoU8EiFbkzkzSuWcl9iDnom
- Token 领取：https://kstation-token.event.zhihu.com/
- 官方 Skill 下载：https://developer-cdn.zhihu.com/zhihu-cli/releases/stable/skill/zhihu-cli-skill.zip

## 项目进度

**过海关（主攻 · 产品 `0.4.0`）**
- [x] 选题与方案一设计确认（文案海关 · 日/韩/东南亚）
- [x] 根 `docs/` + `AGENTS.md` + Wiki + PRD `0.2.0`
- [x] 创建 `customs/` 并实现过关台（规则引擎 32 条 / 10 样本 / 三态降级 / 三页面 / 4 条核心 API + auth 挂钩）
- [x] 全量 UX 收口：自动送检 / 口径恢复 / 过期重查 / 清空撤销 / 关册确认 / 中文三态与证据来源
- [x] 日本优先：稳定证据锚点 / 风险与整体置信度 / 安全事实校验 / 日文定稿独立复制
- [x] `npm test`（197 项）、`npm run lint`、`npm run build` 全绿
- [x] 产品说明计划书
- [x] 知乎开放平台搜索 / 全网搜索接入（无密钥或失败自动降级 mock）
- [x] Editorial Clearance OS 全新视觉：首页直接送检 / 场景模板 / 风险总览 / 双稿对照 / 报告导出，375 / 768 / 1024 / 1440 检查通过
- [x] 公网链接：https://copy-customs-312944-12-1361113379.sh.run.tcloudbase.com
- [x] 演示视频：[`docs/submissions/assets/demo.mp4`](./docs/submissions/assets/demo.mp4)（93.8 秒 · 1920×1080 · 25fps · H.264 · 中文旁白 / 轻 BGM / 硬字幕）

**旧作资产**：询盘医生 / 知辨 / 看山伴侣在当前工作树中未入库（`zhijian/` 为空目录）；本轮默认不作为提交作品。

## 备注

版本与需求变更一律记入 [`docs/VERSION.md`](./docs/VERSION.md)。创作过程材料可补进 `docs/`。
