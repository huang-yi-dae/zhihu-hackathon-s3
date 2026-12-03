# Spec · 过海关 Copy Customs（方案一）

**状态：** 方案一仍有效；视觉已升级为亮色「瑞士审校台」（2026-12-02），见 [瑞士审校台 spec](./2026-12-02-copy-customs-swiss-desk.md)
**对应 PRD：** 产品设计部分仍有效；身份/环境以 PRD `0.1.0` 与 [2026-12-02-auth-env-release.md](./2026-12-02-auth-env-release.md) 为准  
**产品版本：** 原方案 `0.0.0`；当前产品 `0.1.2`
**实现目录：** `customs/`（已实现；以下为原始方案与排期记录）

---

## 1. 决策摘要

| 项 | 结论 |
| --- | --- |
| 主 idea | A「过海关」文案文化海关 |
| 备选 | C「看山有一单」仅预留，v0 不实现 |
| 做法 | 方案一：诊断台为主；闯关后续拓展 |
| 输入 | 推广文案 + 对外话术（小红书/TikTok/X/社群/品牌） |
| 市场 | 日本 / 韩国 / 东南亚 |
| 文档 | 全部在根 `docs/`；知识库 `docs/knowledge/`；规则在根 `AGENTS.md`；版本自 `0.0.0` |

---

## 2. 产品闭环

见 [PRD §3](../PRD.md)。记忆点：通关章（放行/补检/扣关）+ 改写前后对照。

---

## 3. 页面与报告块

- `/` 今日关口 · `/inspect` 过关台 · `/mine` 我的关册  
- 报告固定顺序：通关章 → 雷点清单 → 本地化定稿 + 平台语气 → 依据卡片  

---

## 4. 分析流水线

```
原文案 + market + platform
  → 规则层（jp/kr/sea 信号表，必须带原文片段）
  → 依据检索（知乎搜索 + 全网搜索）
  → LLM（注入海关方法论：安全→文化→平台调性→改写）
  → 失败：样本预烘焙 | 规则兜底
```

**海关方法论（prompt 口径）**

1. 安全/合规宣称（功效、医疗、绝对化）  
2. 文化与礼仪（敬语、谦逊、忌讳、价格与面子）  
3. 平台调性（TikTok / X / 社群 / 品牌）  
4. 改写：保留卖点，去掉雷点，输出可发布一版  

---

## 5. 数据模型（精简）

- `CopySample`：id · title · text · defaultMarket · defaultPlatform · bakedReport?  
- `InspectRequest`：text · market(`jp`|`kr`|`sea`) · platform(`tiktok`|`x`|`community`|`brand`)  
- `InspectReport`：verdict · summary · risks[] · rewrite · toneTips[] · evidence[] · engine(`live`|`demo`|`rules`)  
- `Risk`：severity · quote · reason · fix · marketTag  

---

## 6. 工程结构（拟定）

```
customs/
├── src/app/          # page / inspect / mine + api
├── src/components/   # 通关章、雷点、改写对照、依据
└── src/lib/
    ├── data/samples.ts
    ├── analysis/signals.ts · inspect.ts
    ├── framework/customs.ts
    ├── llm/ · zhihu/
```

骨架从 `inquiry/` 或 `zhijian/` 复制工程模式；**文档不进 `customs/docs/`**。

---

## 7. 知乎能力映射

| 能力 | 用途 |
| --- | --- |
| 热榜 | 今日关口雷区 |
| 知乎搜索 | 报告依据 |
| 全网搜索 | 政策/敏感点补充 |
| 直答 Agent | 实时报告（与直连 LLM 互备） |
| OAuth | 关册偏好（可 mock） |

---

## 8. 排期（提交窗 12.05–12.07）

| 日 | 目标 |
| --- | --- |
| D1 | 建 `customs/` 骨架；9 样本 + 规则；`/inspect` 演示模式；通关章 UI |
| D2 | LLM/zhihu 双模；首页；`/mine` mock；改写对照 |
| D3 | build/lint；比赛用计划书；演示视频；根 README 改主攻 |

---

## 9. 命名

对外名：**过海关 Copy Customs**（可选视觉点缀刘看山，但不做成陪伴产品）。

---

## 10. 自检

- [x] 无 TBD 占位需求  
- [x] 与 PRD `0.0.0` 一致  
- [x] 范围可单次实现计划覆盖  
- [x] 文档根路径明确为仓库 `docs/`  
