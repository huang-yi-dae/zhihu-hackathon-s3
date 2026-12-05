import test from "node:test";
import assert from "node:assert/strict";
import type { OAuthConfig } from "./config";
import { exchangeCodeForToken, fetchZhihuUser } from "./zhihu-oauth";

const config: OAuthConfig = {
  appId: "test-app-id",
  appSecret: "test-app-secret",
  redirectUri: "http://localhost:3000/api/auth/callback",
};

test("换 token 使用表单编码并只发送协议字段", async () => {
  let requestUrl = "";
  let requestInit: RequestInit | undefined;
  const fetchImpl: typeof fetch = async (input, init) => {
    requestUrl = String(input);
    requestInit = init;
    return Response.json({
      access_token: "test-access-token",
      token_type: "Bearer",
      expires_in: 7200,
    });
  };

  const token = await exchangeCodeForToken(config, "test-code", fetchImpl);
  assert.equal(token, "test-access-token");
  assert.equal(requestUrl, "https://openapi.zhihu.com/access_token");
  assert.equal(requestInit?.method, "POST");
  assert.equal(
    new Headers(requestInit?.headers).get("content-type"),
    "application/x-www-form-urlencoded",
  );
  assert.deepEqual(Object.fromEntries(new URLSearchParams(String(requestInit?.body))), {
    app_id: "test-app-id",
    app_key: "test-app-secret",
    grant_type: "authorization_code",
    redirect_uri: "http://localhost:3000/api/auth/callback",
    code: "test-code",
  });
});

test("换 token 同时检查 HTTP 状态、JSON 与非空 access_token", async () => {
  const httpFailure: typeof fetch = async () =>
    Response.json({ access_token: "must-not-be-accepted", error: "provider-detail" }, { status: 403 });
  await assert.rejects(exchangeCodeForToken(config, "test-code", httpFailure), /token_exchange_failed/);

  const emptyToken: typeof fetch = async () => Response.json({ access_token: "   " });
  await assert.rejects(exchangeCodeForToken(config, "test-code", emptyToken), /token_exchange_failed/);

  const invalidJson: typeof fetch = async () => new Response("not-json", { status: 200 });
  await assert.rejects(exchangeCodeForToken(config, "test-code", invalidJson), /token_exchange_failed/);
});

test("token_type 必须为 Bearer（大小写不敏感），expires_in 必须为正数", async () => {
  const valid: typeof fetch = async () => Response.json({
    access_token: "test-access-token",
    token_type: "bEaReR",
    expires_in: 1,
  });
  assert.equal(await exchangeCodeForToken(config, "test-code", valid), "test-access-token");

  const invalidPayloads: unknown[] = [
    { access_token: "test-access-token", expires_in: 7200 },
    { access_token: "test-access-token", token_type: "Basic", expires_in: 7200 },
    { access_token: "test-access-token", token_type: "Bearer" },
    { access_token: "test-access-token", token_type: "Bearer", expires_in: 0 },
    { access_token: "test-access-token", token_type: "Bearer", expires_in: -1 },
    { access_token: "test-access-token", token_type: "Bearer", expires_in: "7200" },
    { access_token: "test-access-token", token_type: "Bearer", expires_in: null },
    [],
  ];
  for (const payload of invalidPayloads) {
    const fetchImpl: typeof fetch = async () => Response.json(payload);
    await assert.rejects(exchangeCodeForToken(config, "test-code", fetchImpl), /token_exchange_failed/);
  }
});

test("用户信息使用 Bearer token，并以 hash_id 作为稳定 sub", async () => {
  let requestUrl = "";
  let requestInit: RequestInit | undefined;
  const fetchImpl: typeof fetch = async (input, init) => {
    requestUrl = String(input);
    requestInit = init;
    return Response.json({
      hash_id: "hash-id-1",
      fullname: "测试审校员",
      avatar_path: "https://example.com/avatar.jpg",
    });
  };

  const user = await fetchZhihuUser("test-access-token", fetchImpl);
  assert.deepEqual(user, {
    sub: "hash-id-1",
    name: "测试审校员",
    avatarUrl: "https://example.com/avatar.jpg",
  });
  assert.equal(requestUrl, "https://openapi.zhihu.com/user");
  assert.equal(requestInit?.method, "GET");
  assert.equal(new Headers(requestInit?.headers).get("authorization"), "Bearer test-access-token");
});

test("用户信息缺少 hash_id 时拒绝建立身份", async () => {
  const fetchImpl: typeof fetch = async () =>
    Response.json({ uid: "9007199254740993", fullname: "不应回退 uid" });
  assert.equal(await fetchZhihuUser("test-access-token", fetchImpl), null);
});

test("用户字段做类型与长度限制，头像非空时必须为 HTTPS", async () => {
  const validWithoutDisplayFields: typeof fetch = async () => Response.json({ hash_id: "hash-id-1" });
  assert.deepEqual(await fetchZhihuUser("test-access-token", validWithoutDisplayFields), {
    sub: "hash-id-1",
    name: "知乎用户",
    avatarUrl: "",
  });

  const validAtLimits: typeof fetch = async () => Response.json({
    hash_id: "h".repeat(128),
    fullname: "n".repeat(256),
    avatar_path: `https://example.com/${"a".repeat(2048 - "https://example.com/".length)}`,
  });
  assert.equal((await fetchZhihuUser("test-access-token", validAtLimits))?.sub.length, 128);

  const invalidPayloads: unknown[] = [
    [],
    { hash_id: 123, fullname: "name", avatar_path: "" },
    { hash_id: "h".repeat(129), fullname: "name", avatar_path: "" },
    { hash_id: "hash-id-1", fullname: 123, avatar_path: "" },
    { hash_id: "hash-id-1", fullname: "n".repeat(257), avatar_path: "" },
    { hash_id: "hash-id-1", fullname: "name", avatar_path: 123 },
    { hash_id: "hash-id-1", fullname: "name", avatar_path: `https://example.com/${"a".repeat(2048)}` },
    { hash_id: "hash-id-1", fullname: "name", avatar_path: "http://example.com/avatar.jpg" },
    { hash_id: "hash-id-1", fullname: "name", avatar_path: "javascript:alert(1)" },
  ];
  for (const payload of invalidPayloads) {
    const fetchImpl: typeof fetch = async () => Response.json(payload);
    await assert.rejects(fetchZhihuUser("test-access-token", fetchImpl), /user_fetch_failed/);
  }
});

test("用户信息 HTTP 失败或非法 JSON 时返回稳定错误", async () => {
  const httpFailure: typeof fetch = async () => Response.json({ error: "provider-detail" }, { status: 500 });
  await assert.rejects(fetchZhihuUser("test-access-token", httpFailure), /user_fetch_failed/);

  const invalidJson: typeof fetch = async () => new Response("not-json", { status: 200 });
  await assert.rejects(fetchZhihuUser("test-access-token", invalidJson), /user_fetch_failed/);
});
