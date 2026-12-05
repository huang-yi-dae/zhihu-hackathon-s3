# 登录分层 · 本仓库索引

对照 Hackathon 认证任务书（源目录）：

`D:\Develop\Wiki\03_Output\Hackathon\auth`

本仓库**不复制**长文附录的全文；落地以本页阶段表 + PRD §5 + 各阶段摘要为准。

| 层级 | 源文件 | 本产品状态 |
| --- | --- | --- |
| L0 快速运行（免登录匿名） | `01-快速运行阶段.md` | **已实现，默认主路径** |
| L1 MVP 普通登录 + 匿名迁移 | `02-MVP普通登录阶段.md` | 预留，未实现 |
| L2 官方平台登录（知乎） | `扩展-官方平台登录.md` | **已部署；公网跳转 / state / 失败回调已复验，真实授权待用户本人完成** |
| L2 官方平台登录（观猹） | `扩展-官方平台登录.md` | 未实现 |
| L3 安全与运营 | `扩展-安全与运营能力.md` | 基础稳定后单项拆 |

## 对本产品的裁剪

- 「过海关」主路径（送检 → 报告 → 复制）在 L0 必须完整可用，登录永远不阻塞 `/`、`/inspect`、`/mine`。
- `/mine` 关册与偏好仍只存浏览器 `localStorage`；知乎登录只丰富身份卡展示，**不上传、不云同步**。
- L2 当前只接入知乎官方 OAuth；观猹与 L1 邮箱密码不在本次范围。
- 真实知乎授权联调与部署由人工完成；自动化测试全部使用假配置与本地 mock，不依赖真实网络或真实密钥。

## 知乎 OAuth 接口（0.2.0）

| 接口 | 行为 |
| --- | --- |
| `GET /api/auth/login` | 按 IP 基础限流 20 次/分钟；配置缺失时重定向 `/?auth=error&reason=not_configured`；否则写 10 分钟签名 HttpOnly `customs_oauth_state` Cookie 并 302 到知乎授权地址 |
| `GET /api/auth/callback` | 按 IP 基础限流 20 次/分钟；只接受单个官方 `authorization_code`（最长 2048 字符）；校验 state 后服务端换 Token、拉用户、建立本站会话；成功 302 到 `/?auth=success`，失败只返回稳定短码 |
| `GET /api/auth/me` | 返回 `{user}` 或 `{user:null}`，`Cache-Control: no-store` |
| `POST /api/auth/logout` | 有 `Origin` 时校验同源（含 `x-forwarded-host` / `x-forwarded-proto`），跨源返回 403 且不清 Cookie；同源或无 `Origin` 时清除本站 `customs_session` Cookie，返回 `{ok:true}`；不等于解绑知乎 |

## 安全契约

- 授权 URL 仅含 `redirect_uri`、`app_id`、`response_type=code`、`state`，不添加 scope / PKCE。
- state 使用密码学随机数，签名 HttpOnly Cookie **绑定浏览器、短时有效（10 分钟）、回调后由浏览器删除**。当前实现不是服务端原子消费；防重放主要依赖知乎授权码一次性与 state 校验。
- 生产环境由 `APP_ENV=production` 或 `NODE_ENV=production` 判定；`redirect_uri` 必须 HTTPS，且禁止 URL credentials / hash。`appId`、`appSecret`、`redirectUri` 分别限制为 128 / 512 / 2048 字符。
- 换 Token 使用 `application/x-www-form-urlencoded`，字段为 `app_id`、`app_key`、`grant_type=authorization_code`、`redirect_uri`、`code`；同时检查 HTTP、响应体、非空 `access_token`、`token_type=Bearer`（大小写不敏感）与正数 `expires_in`。
- 用户接口使用 `Authorization: Bearer <oauth_access_token>`；只以非空 `hash_id` 作为稳定 `sub`，并限制 `hash_id` / `fullname` / `avatar_path` 的类型与长度；`avatar_path` 非空时必须为 HTTPS。
- 本站会话为无数据库 HMAC-SHA256 签名 base64url Cookie：`customs_session`、HttpOnly、SameSite=Lax、production / HTTPS 带 Secure、Path=/、7 天；`sub` / `name` / `avatarUrl` 分别限制为 128 / 256 / 2048 字符，头像只允许空值或 HTTPS。
- 可选 `AUTH_SESSION_SECRET`；未配置时用 `ZHIHU_OAUTH_APP_SECRET` 经域分离 HMAC 派生。`ZHIHU_ACCESS_SECRET` 只用于知乎搜索，禁止复用于 OAuth 或会话签名。
- `/api/auth/login` 与 `/api/auth/callback` 使用进程内固定窗口基础限流（各 20 次/分钟）；超限重定向稳定短码 `rate_limited`。多实例部署时需由平台或共享存储补充分布式限流。
- token / code / app_key / 知乎原始错误不进入 URL 或日志。

## 相关文档

- [PRD §5](../PRD.md)
- [spec · 认证与环境](../specs/2026-12-02-auth-env-release.md)
- [Wiki · 身份](../knowledge/identity-and-auth.md)
- [Wiki · 环境与发布](../knowledge/development-and-release.md)
