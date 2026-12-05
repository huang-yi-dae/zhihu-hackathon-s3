# 身份与登录

[返回 Wiki 首页](./README.md)

**状态：** L0 与知乎 L2 已实现并部署（产品 `0.2.0`）；L1 未实现；公网跳转 / state / 失败回调已复验，真实知乎授权待用户本人完成
**索引：** [docs/auth/README.md](../auth/README.md)
**源任务书：** `D:\Develop\Wiki\03_Output\Hackathon\auth`
**源码：** `customs/src/lib/auth/*` · `customs/src/app/api/auth/*` · `customs/src/components/Navbar.tsx` · `customs/src/components/mine/GateBookPanel.tsx`

## 水位

| 级 | 能力 | 本仓状态 |
| --- | --- | --- |
| L0 | 匿名免登录，核心过关可用 | **已实现，默认主路径** |
| L1 | 邮箱密码 + 匿名数据迁移 + 同一本站会话 | 预留，未实现 |
| L2 | 知乎官方回调 → 无数据库本站签名会话 | **已部署；公网跳转 / state / 失败回调已复验，真实授权待用户本人完成** |
| L2 | 观猹官方回调 | 未实现 |
| L3 | 账号级限流、验证码、找回密码等 | 未开始；当前 `/api/inspect`、`/api/auth/login`、`/api/auth/callback` 各有 20 次/分钟基础 IP 限流 |

## L0 实现细节

- 匿名 ID：`localStorage` key `customs_anonymous_id`，值形如 `anon_<uuid>`；首次访问生成，刷新保持
- 送检记录：`localStorage` key `customs_gate_book`，最多 20 条，只存本机，不上传服务端；新记录保存完整 `text`，支持 `/inspect?entry=<id>` 回看并自动重查；旧记录缺少 `text` 仍兼容
- 上次口径：`localStorage` key `customs_preferences`，保存最近一次成功送检的 `market` / `platform`；无 query 进入过关台时自动恢复
- 读取方式：`useSyncExternalStore` 订阅本地存储 store，SSR 返回空快照，避免 hydration 不一致；偏好保存在同一模块缓存，保存后同步更新快照
- `localStorage` 不可用（隐私模式等）时静默降级为空值，不阻塞主路径
- 关册清空需二次确认；取消不删除，确认后回到空态。清空只影响本机记录，不涉及服务端数据

## 知乎 L2 实现细节

- `GET /api/auth/login`：按转发 IP 做 20 次/分钟进程内基础限流；读取 `ZHIHU_OAUTH_APP_ID` / `ZHIHU_OAUTH_APP_SECRET` / `ZHIHU_OAUTH_REDIRECT_URI`，缺失时重定向稳定错误码。配置齐全时生成 32 字节密码学随机 state，写入签名 HttpOnly `customs_oauth_state` Cookie（10 分钟），302 到 `https://openapi.zhihu.com/authorize`。
- 授权 URL 只含 `redirect_uri`、`app_id`、`response_type=code`、`state`；不添加 scope / PKCE。生产环境（`APP_ENV=production` 或 `NODE_ENV=production`）强制 HTTPS 回调地址，并禁止 URL credentials / hash；配置字段有长度上限。
- `GET /api/auth/callback`：按转发 IP 做 20 次/分钟进程内基础限流；先校验 state Cookie 签名、有效期与 query state，再只读取单个官方 `authorization_code`（最长 2048 字符），拒绝重复参数。所有出口都清理 state Cookie；失败不建立会话，也不清除原本有效的 `customs_session`。
- state 是**浏览器绑定、短时有效、回调后由浏览器删除**的签名 Cookie，不是服务端原子消费；防重放主要依赖知乎授权码一次性与 state 校验。
- 换 Token：服务端 `POST https://openapi.zhihu.com/access_token`，`application/x-www-form-urlencoded`，字段 `app_id`、`app_key`、`grant_type=authorization_code`、`redirect_uri`、`code`；HTTP、JSON、非空 `access_token`、`token_type=Bearer`（大小写不敏感）与正数 `expires_in` 必须同时通过。
- 用户：`GET https://openapi.zhihu.com/user`，`Authorization: Bearer <oauth_access_token>`；`hash_id` 作为稳定 `sub`，缺失即拒绝；`hash_id` / `fullname` / `avatar_path` 限制类型与长度，`avatar_path` 非空时必须为 HTTPS。
- 本站会话：`customs_session`，payload `sub/name/avatarUrl/iat/exp`，HMAC-SHA256 + base64url，常量时间比较；HttpOnly、SameSite=Lax、production / HTTPS 带 Secure、Path=/、7 天。重复同名 Cookie 拒绝读取；用户字段有长度上限且头像只允许空值或 HTTPS。
- 签名密钥：可选 `AUTH_SESSION_SECRET`；留空时用 `ZHIHU_OAUTH_APP_SECRET` 通过 `customs/auth/<purpose>/v1` 域分离 HMAC 派生。`ZHIHU_ACCESS_SECRET` 与 OAuth 无关，禁止复用。
- `GET /api/auth/me`：返回 `{user}` 或 `{user:null}`，`Cache-Control: no-store`。前端只有确认非空用户后才显示登录成功，并用 `history.replaceState` 清理 `auth` / `reason` 临时参数。
- `POST /api/auth/logout`：有 `Origin` 时按请求 Origin 与转发后的 Host / Proto 校验同源，跨源返回 403 且不清 Cookie；无 `Origin` 允许。同源时只清除本站会话 Cookie 并返回 `{ok:true}`，不等于解绑知乎。
- 回调失败短码：`not_configured`、`invalid_state`、`missing_code`、`invalid_code`、`token_exchange_failed`、`user_fetch_failed`、`missing_hash_id`、`session_failed`、`rate_limited`。不把 token / code / app_key / 知乎原始错误写进 URL 或日志。

## 前端身份展示

- `AuthProvider` / `useAuth` 挂载时读取 `/api/auth/me`；只有 `user` 非空才显示 `auth=success`，错误提示可保留，但成功 / 错误结果读取后都用 `history.replaceState` 清理 `auth` / `reason`。
- Navbar 未登录显示「知乎登录」；已登录显示知乎昵称 + 「退出」。
- `/mine` 身份卡显示「知乎已登录」或「免登录可用」，但明确关册与偏好仍只存本机，不会云同步。

## 契约摘要（已落实）

- **主路径不被登录阻塞**：`/`、`/inspect`、`/mine` 均无登录门槛；无 key demo / rules 与知乎搜索降级保持不变。
- **权限只认服务端会话**：`/api/auth/me` 只验证签名 Cookie，不接受客户端传入的身份标识。
- **OAuth 授权成功 ≠ 本站已登录**：只有换 Token、拉用户、取得 `hash_id` 并建立本站会话后，才重定向 `auth=success`。
- **退出本站 ≠ 解绑官方账号**：`/api/auth/logout` 不调用知乎解绑，也不删除本机关册。

## 与产品模块

- `/inspect`：L0 即可，无任何登录提示打断。
- `/mine`：身份卡展示知乎登录态；记录仍只存本机，可一键回看，清空需确认。
- `/api/preferences`：仍返回本机演示偏好，不因知乎登录而冒充服务端持久化。

## 未来 Skill

流程固定后打包 Auth Skill：扫描仓库水位 → 交互选目标级 → 按任务书改造并提醒双环境 / 迁移门禁。
