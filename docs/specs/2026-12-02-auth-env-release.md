# Spec · 登录分层 · 双环境 · 迁移门禁

**状态：** 分层与环境 spec；L0、双环境与知乎 L2 代码已实现，L1 / 观猹未实现；知乎真实联调与部署待人工验证
**产品版本：** 原 `0.0.0`；当前产品 `0.2.0`
**参考：** `D:\Develop\Wiki\03_Output\Hackathon\auth`

---

## 1. 登录水位

```
L0 匿名免登录 ──► L1 邮箱密码 + 匿名迁移 ──► L2 观猹/知乎 OAuth ──► L3 安全运营单项
     ▲
  黑客松首交默认停在这里（主路径）
```

| 水位 | 必须真 | 禁止 |
| --- | --- | --- |
| L0 | 无登录完成过关；匿名 ID 刷新保持；非法 owner 不串数据 | 同时上 JWT+邮箱+OAuth |
| L1 | 注册/登录/登出；匿名业务数据迁到正式用户；服务端会话 | 信任客户端 userId；无事务硬伪迁移 |
| L2 | OAuth 成功 → 本站同一会话；失败不假登录 | 仅凭第三方邮箱静默合并账号 |
| L3 | 按单项任务书 | 塞进 L0/L1 一次性大爆炸 |

实现顺序与验收句式以源任务书为准；本仓库索引见 [docs/auth/README.md](../auth/README.md)。

## 2. 双环境本地文件

| 别名 | 文件名 | git |
| --- | --- | --- |
| ENV.Local.Test | `.env.local.test` | ignore |
| ENV.Local.Production | `.env.local.production` | ignore |

另提供 `.env.example`（可含分环境注释）。脚本/文档须写明加载哪套文件，避免误连生产。

典型分环境变量：`LLM_*`、`ZHIHU_ACCESS_SECRET`、`ZHIHU_OAUTH_APP_ID` / `ZHIHU_OAUTH_APP_SECRET` / `ZHIHU_OAUTH_REDIRECT_URI`、可选 `AUTH_SESSION_SECRET`、数据库 URL（若有）、`APP_ENV=test|production`。`ZHIHU_ACCESS_SECRET` 与 OAuth 无关，禁止复用。

## 3. 推送前迁移检查

引入 DB 后，每次推送/发版前清单：

1. 本变更是否改动 schema / 迁移文件？  
2. 若是：迁移文件是否已加入版本库？本地/测试库是否已应用？生产应用步骤是否写明？  
3. 若否：在 PR/提交说明或 `VERSION.md` 记「无需迁移」。  
4. 禁止：未核对迁移就推会破坏旧库的代码。

无 DB 阶段：每次仍快速确认「仍无持久化 schema」即可。

## 4. 未来 Auth Skill（规划，不本周实现）

触发后应能：

1. 扫描仓库：当前登录水位（L0/L1/L2）、是否有迁移、环境文件是否齐全  
2. 交互选择目标水位  
3. 拉取对应任务书步骤并按本仓结构改造  
4. 提醒双环境与迁移门禁  

Skill 打包时机：本仓 L0→L1（或 L2）流程跑通并文档固定之后。

## 5. 自检

- [x] 与 PRD `0.1.0` §5–§6 一致  
- [x] 不强迫黑客松首交做完 L1/L2  
- [x] 环境文件命名与「不得提交密钥」写清  
