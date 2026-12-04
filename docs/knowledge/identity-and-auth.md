# 身份与登录

[返回 Wiki 首页](./README.md)

**状态：** L0 已实现（产品 `0.1.9`）；L1 / L2 仅留挂钩
**索引：** [docs/auth/README.md](../auth/README.md)
**源任务书：** `D:\Develop\Wiki\03_Output\Hackathon\auth`
**源码：** `customs/src/lib/auth/anonymous.ts` · `useGateBook.ts` · `customs/src/app/api/auth/*`

## 水位

| 级 | 能力 | 本仓状态 |
| --- | --- | --- |
| L0 | 匿名免登录，核心过关可用 | **已实现** |
| L1 | 邮箱密码 + 匿名数据迁移 + 本站会话 | 预留，未实现 |
| L2 | 观猹 / 知乎等官方回调 → 同一本站会话 | 挂钩占位，未实现 |
| L3 | 账号级限流、验证码、找回密码等 | 未开始；当前仅 `/api/inspect` 有 20 次/分钟基础 IP 限流 |

## L0 实现细节

- 匿名 ID：`localStorage` key `customs_anonymous_id`，值形如 `anon_<uuid>`；首次访问生成，刷新保持
- 送检记录：`localStorage` key `customs_gate_book`，最多 20 条，只存本机，不上传服务端；新记录保存完整 `text`，支持 `/inspect?entry=<id>` 回看并自动重查
- 上次口径：`localStorage` key `customs_preferences`，保存最近一次成功送检的 `market` / `platform`；无 query 进入过关台时自动恢复
- 读取方式：`useSyncExternalStore` 订阅本地存储 store，SSR 返回空快照，避免 hydration 不一致；偏好保存在同一模块缓存，保存后同步更新快照
- `localStorage` 不可用（隐私模式等）时静默降级为空值，不阻塞主路径
- 关册清空需二次确认；取消不删除，确认后回到空态。清空只影响本机记录，不涉及服务端数据

## 契约摘要（已落实）

- **主路径不被登录阻塞**：`/`、`/inspect`、`/mine` 均无登录门槛
- **权限只认服务端会话**：当前无服务端会话；`/api/preferences` 不接受也不信任客户端传来的身份标识
- **OAuth 授权成功 ≠ 本站已登录**：`/api/auth/login` 与 `/api/auth/callback` 返回 `501` 并说明未启用，绝不返回伪造的登录态
- **退出本站 ≠ 解绑官方账号**：`/api/auth/logout` 说明当前无服务端会话，清除匿名身份在 `/mine` 内操作

## 与产品模块

- `/inspect`：L0 即可，无任何登录提示打断
- `/mine`：展示匿名关员 ID、最近一次真实送检口径与本机送检记录；记录可一键回看，清空需确认；文案注明 L1+ 的规划，不做假的「登录后同步」按钮

## 未来 Skill

流程固定后打包 Auth Skill：扫描仓库水位 → 交互选目标级 → 按任务书改造并提醒双环境 / 迁移门禁。
