# 开发与版本发布

[返回 Wiki 首页](./README.md)

## 文档根（强制）

所有主交付文档只在仓库根 `docs/`：

| 类型 | 路径 |
| --- | --- |
| 当前 PRD | `docs/PRD.md` |
| PRD 历史快照 | `docs/prd/vX.Y.Z.md` |
| Spec | `docs/specs/` |
| Wiki | `docs/knowledge/` |
| 登录分层索引 | `docs/auth/` |
| 版本账本 | `docs/VERSION.md` |
| 实现计划 | `docs/plans/` |
| Agent 规则 | 根 `AGENTS.md` |

## 双环境（ENV.Local.*）

| 别名 | 文件 | git |
| --- | --- | --- |
| ENV.Local.Test | `.env.local.test` | 禁止提交 |
| ENV.Local.Production | `.env.local.production` | 禁止提交 |

- `.env.example` 只列键名与说明。
- 测试与生产的 LLM/知乎/OAuth redirect/DB 必须可分离。
- 文档与脚本写清加载哪一套，避免误用生产。

## 版本轴（自 `0.0.0`）

1. **产品版本**：可交付小功能 +patch；里程碑 +minor；方向推翻 +major。实现后同步 `customs/package.json` 与 `PRODUCT_VERSION`。
2. **PRD 版本**：需求实质改版时递增；改前快照进 `docs/prd/`。
3. **账本**：追加 `docs/VERSION.md`。

## 推送前迁移门禁

```text
改动是否触及 schema / 迁移文件？
  ├─ 是 → 迁移是否已提交？测试环境是否验证？生产步骤是否写清？
  └─ 否 → 注明「无需迁移」
未核对 → 不得推送共享分支 / 生产
```

无 DB 阶段：确认「仍无持久化 schema」即可。

## 实现命令（已验证）

```bash
cd customs
npm install
cp .env.example .env.local.test          # Windows: copy .env.example .env.local.test
cp .env.local.test .env.local            # Windows: copy .env.local.test .env.local
npm run dev
npm test        # node:test + tsx，197 项（含 38 项 OAuth / 会话 / auth 路由）
npm run lint
npm run build
```

> 本机首次 `npm install` 若在依赖解析阶段长时间停滞，使用 `npm install --legacy-peer-deps` 并确保 `NODE_ENV` 非 `production`（否则 devDependencies 会被跳过）。

## CloudBase CloudRun 部署

- 环境：`dae-d3g1pq9igc83322ae`（上海）
- 服务：`copy-customs`
- 公网地址：https://copy-customs-312944-12-1361113379.sh.run.tcloudbase.com
- 构建：Dockerfile 多阶段构建，Node.js 22，Next.js standalone
- 运行：`PORT=3000`、`HOSTNAME=0.0.0.0`
- 规格：`0.5 CPU / 1 GB / MinNum=0 / MaxNum=1`
- 密钥：仅 CloudRun 环境变量 `LLM_API_KEY` / `ZHIHU_ACCESS_SECRET` / `ZHIHU_OAUTH_APP_ID` / `ZHIHU_OAUTH_APP_SECRET` / `ZHIHU_OAUTH_REDIRECT_URI` / 可选 `AUTH_SESSION_SECRET`；本地 `.env.local.test` / `.env.local.production` 均 gitignore
- 公网当前为产品 `0.4.0`；知乎 OAuth 真实授权、刷新保持、退出清除与重新登录均已通过
- 产品 `0.4.0` 已部署并通过 197 项测试 / lint / build；首页送检、模板、风险总览、双稿与导出复验通过，**无需迁移**

重新部署（在 `customs/` 目录）：

```bash
npm run prepare:cloudrun
npm run deploy:cloudrun
```

`prepare:cloudrun` 只复制 Docker 构建必需文件到 `.cloudrun-staging/`，并强制拒绝任何 `.env*`。CloudBase CLI 的 `cloudrun deploy` 不读取 `.gitignore` / `.dockerignore` 来排除上传文件，因此不能直接用 `--source .`。

已有服务时 CLI 会询问是否灰度发布；常规发布选择“否”，成功后自动切换全量流量。

## 黑客松交付检查

- [x] 免登录主路径可运行（本地 `npm run build` + `next start` 已验证 `/`、`/inspect`、`/mine` 均 200）
- [x] 产品说明计划书：[docs/submissions/copy-customs-计划书.md](../submissions/copy-customs-计划书.md)
- [x] 公网可运行链接：https://copy-customs-312944-12-1361113379.sh.run.tcloudbase.com
- [x] 演示视频：[`docs/submissions/assets/demo.mp4`](../submissions/assets/demo.mp4)（93.8 秒 · 1920×1080 · 25fps · H.264 · 中文旁白 / 轻 BGM / 硬字幕）
- [x] `VERSION.md`、PRD、知识库与代码一致
- [x] `.env.example` 齐全；`.env.local*` 已 gitignore，密钥未入库
- [x] 无持久化 schema，账本已标明「无需迁移」
- [x] 产品 `0.3.0`：证据锚点 / 置信度 / 事实校验 / 日本语定稿；未修改知乎 OAuth 代码
- [x] 知乎 OAuth 真实授权联调（授权、刷新保持、退出清除、重新登录均通过）
