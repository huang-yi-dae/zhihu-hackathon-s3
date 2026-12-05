import test from "node:test";
import assert from "node:assert/strict";
import { GET as login } from "./login/route";
import { GET as callback } from "./callback/route";
import { GET as me } from "./me/route";
import { POST as logout } from "./logout/route";
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  createSessionCookie,
  verifyOAuthState,
} from "../../../lib/auth/session";

const ENV_KEYS = [
  "AUTH_SESSION_SECRET",
  "ZHIHU_OAUTH_APP_ID",
  "ZHIHU_OAUTH_APP_SECRET",
  "ZHIHU_OAUTH_REDIRECT_URI",
  "APP_ENV",
  "NODE_ENV",
] as const;

const originalEnv = new Map(ENV_KEYS.map((key) => [key, process.env[key]]));
const originalFetch = globalThis.fetch;

function restoreEnv() {
  for (const key of ENV_KEYS) {
    const value = originalEnv.get(key);
    if (value === undefined) delete process.env[key];
    else (process.env as Record<string, string | undefined>)[key] = value;
  }
}

function configure() {
  delete process.env.AUTH_SESSION_SECRET;
  process.env.ZHIHU_OAUTH_APP_ID = "test-app-id";
  process.env.ZHIHU_OAUTH_APP_SECRET = "test-app-secret";
  process.env.ZHIHU_OAUTH_REDIRECT_URI = "http://localhost:3000/api/auth/callback";
  process.env.APP_ENV = "test";
  Object.assign(process.env, { NODE_ENV: "test" });
}

function setCookies(response: Response): string[] {
  return response.headers.getSetCookie();
}

function findCookie(response: Response, name: string): string | undefined {
  return setCookies(response).find((cookie) => cookie.startsWith(`${name}=`));
}

function cookiePair(header: string, name: string): string {
  const prefix = `${name}=`;
  const part = header.split(";").find((item) => item.trim().startsWith(prefix));
  assert.ok(part, `missing ${name} cookie`);
  return part.trim();
}

let loginHelperSequence = 0;

async function startLogin(): Promise<{ state: string; statePair: string }> {
  loginHelperSequence += 1;
  const response = await login(new Request("http://localhost/api/auth/login", {
    headers: { "x-forwarded-for": `login-helper-${loginHelperSequence}` },
  }));
  assert.equal(response.status, 302);
  const location = response.headers.get("location");
  assert.ok(location);
  const state = new URL(location).searchParams.get("state");
  assert.ok(state);
  const stateCookie = findCookie(response, STATE_COOKIE_NAME);
  assert.ok(stateCookie);
  const statePair = cookiePair(stateCookie, STATE_COOKIE_NAME);
  assert.equal(
    verifyOAuthState(new Request("http://localhost/api/auth/callback", {
      headers: { cookie: statePair },
    }), state),
    true,
  );
  return { state, statePair };
}

function callbackRequest(
  state: string,
  code: string,
  parameter: "authorization_code" | "authorizationization_code" | "code" = "authorization_code",
  extraCookies: string[] = [],
): Request {
  const url = new URL("http://localhost/api/auth/callback");
  url.searchParams.set("state", state);
  url.searchParams.set(parameter, code);
  return new Request(url, {
    headers: { cookie: [...extraCookies].join("; ") },
  });
}

function installSuccessfulProviderFetch() {
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url === "https://openapi.zhihu.com/access_token") {
      return Response.json({
        access_token: "test-access-token",
        token_type: "Bearer",
        expires_in: 7200,
      });
    }
    if (url === "https://openapi.zhihu.com/user") {
      return Response.json({
        hash_id: "hash-id-1",
        fullname: "测试审校员",
        avatar_path: "https://example.com/avatar.jpg",
      });
    }
    throw new Error("unexpected network call");
  };
}

const user = {
  sub: "hash-id-1",
  name: "测试审校员",
  avatarUrl: "https://example.com/avatar.jpg",
};

test("登录配置缺失时重定向稳定错误码，不写 state Cookie", async () => {
  try {
    delete process.env.ZHIHU_OAUTH_APP_ID;
    const response = await login(new Request("http://localhost/api/auth/login"));
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("location"), "/?auth=error&reason=not_configured");
    assert.equal(findCookie(response, STATE_COOKIE_NAME), undefined);
  } finally {
    restoreEnv();
  }
});

test("登录成功写入签名 state Cookie 并 302 到知乎授权地址", async () => {
  try {
    configure();
    const response = await login(new Request("http://localhost/api/auth/login"));
    assert.equal(response.status, 302);
    const location = response.headers.get("location");
    assert.ok(location);
    const url = new URL(location);
    assert.equal(url.origin, "https://openapi.zhihu.com");
    assert.equal(url.pathname, "/authorize");
    assert.equal(url.searchParams.get("app_id"), "test-app-id");
    assert.equal(url.searchParams.get("response_type"), "code");
    assert.equal(url.searchParams.get("redirect_uri"), "http://localhost:3000/api/auth/callback");
    assert.equal(url.searchParams.has("scope"), false);
    assert.equal(url.searchParams.has("code_challenge"), false);

    const stateCookie = findCookie(response, STATE_COOKIE_NAME);
    assert.ok(stateCookie);
    assert.match(stateCookie, /HttpOnly/);
    assert.match(stateCookie, /SameSite=Lax/);
    assert.match(stateCookie, /Max-Age=600/);
  } finally {
    restoreEnv();
  }
});

test("回调 state 缺失、不匹配或过期时拒绝，并始终清理 state Cookie", async (t) => {
  try {
    configure();
    const { state, statePair } = await startLogin();

    const missingCookie = await callback(new Request(
      "http://localhost/api/auth/callback?state=wrong&authorization_code=test-code",
    ));
    assert.equal(missingCookie.headers.get("location"), "/?auth=error&reason=invalid_state");
    assert.ok(findCookie(missingCookie, STATE_COOKIE_NAME));

    const mismatch = await callback(callbackRequest("wrong-state", "test-code", "authorization_code", [statePair]));
    assert.equal(mismatch.headers.get("location"), "/?auth=error&reason=invalid_state");
    assert.ok(findCookie(mismatch, STATE_COOKIE_NAME));
    assert.equal(findCookie(mismatch, SESSION_COOKIE_NAME), undefined);

    const now = Date.now();
    t.mock.method(Date, "now", () => now + 601_000);
    const expired = await callback(callbackRequest(state, "test-code", "authorization_code", [statePair]));
    assert.equal(expired.headers.get("location"), "/?auth=error&reason=invalid_state");
    assert.ok(findCookie(expired, STATE_COOKIE_NAME));
  } finally {
    restoreEnv();
  }
});

test("回调缺少 authorization code 时返回 missing_code，不建立会话", async () => {
  try {
    configure();
    const { state, statePair } = await startLogin();
    const response = await callback(new Request(
      `http://localhost/api/auth/callback?state=${encodeURIComponent(state)}`,
      { headers: { cookie: statePair } },
    ));
    assert.equal(response.headers.get("location"), "/?auth=error&reason=missing_code");
    assert.ok(findCookie(response, STATE_COOKIE_NAME));
    assert.equal(findCookie(response, SESSION_COOKIE_NAME), undefined);
  } finally {
    restoreEnv();
  }
});

test("回调只接受官方 authorization_code，成功后建立可被 /me 验证的会话", async () => {
  try {
    configure();
    installSuccessfulProviderFetch();

    const { state, statePair } = await startLogin();
    const response = await callback(callbackRequest(state, "test-code", "authorization_code", [statePair]));
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("location"), "/?auth=success");
    assert.ok(findCookie(response, STATE_COOKIE_NAME));

    const sessionCookie = findCookie(response, SESSION_COOKIE_NAME);
    assert.ok(sessionCookie);
    assert.match(sessionCookie, /HttpOnly/);
    assert.match(sessionCookie, /SameSite=Lax/);
    assert.match(sessionCookie, /Max-Age=604800/);

    const meResponse = await me(new Request("http://localhost/api/auth/me", {
      headers: { cookie: cookiePair(sessionCookie, SESSION_COOKIE_NAME) },
    }));
    assert.equal(meResponse.headers.get("cache-control"), "no-store");
    assert.deepEqual(await meResponse.json(), { user });
  } finally {
    globalThis.fetch = originalFetch;
    restoreEnv();
  }
});

test("回调拒绝 code 别名、重复 authorization_code 与超长授权码", async () => {
  try {
    configure();
    let fetchCalled = false;
    globalThis.fetch = async () => {
      fetchCalled = true;
      throw new Error("must not exchange an invalid code");
    };

    for (const parameter of ["authorizationization_code", "code"] as const) {
      const { state, statePair } = await startLogin();
      const response = await callback(callbackRequest(state, "test-code", parameter, [statePair]));
      assert.equal(response.headers.get("location"), "/?auth=error&reason=missing_code");
      assert.ok(findCookie(response, STATE_COOKIE_NAME));
      assert.equal(findCookie(response, SESSION_COOKIE_NAME), undefined);
    }

    const duplicate = await startLogin();
    const duplicateUrl = new URL("http://localhost/api/auth/callback");
    duplicateUrl.searchParams.set("state", duplicate.state);
    duplicateUrl.searchParams.append("authorization_code", "first-code");
    duplicateUrl.searchParams.append("authorization_code", "second-code");
    const duplicateResponse = await callback(new Request(duplicateUrl, {
      headers: { cookie: duplicate.statePair },
    }));
    assert.equal(duplicateResponse.headers.get("location"), "/?auth=error&reason=invalid_code");
    assert.equal(findCookie(duplicateResponse, SESSION_COOKIE_NAME), undefined);

    const tooLong = await startLogin();
    const tooLongResponse = await callback(callbackRequest(
      tooLong.state,
      "c".repeat(2049),
      "authorization_code",
      [tooLong.statePair],
    ));
    assert.equal(tooLongResponse.headers.get("location"), "/?auth=error&reason=invalid_code");
    assert.equal(findCookie(tooLongResponse, SESSION_COOKIE_NAME), undefined);
    assert.equal(fetchCalled, false);
  } finally {
    globalThis.fetch = originalFetch;
    restoreEnv();
  }
});

test("换 token 失败只返回稳定短码，不泄漏上游内容，也不清除原本有效会话", async () => {
  try {
    configure();
    const { state, statePair } = await startLogin();
    const existingSession = createSessionCookie(
      user,
      new Request("http://localhost/api/auth/callback"),
    );
    assert.ok(existingSession);
    const existingSessionPair = cookiePair(existingSession, SESSION_COOKIE_NAME);

    globalThis.fetch = async () => Response.json({
      access_token: "test-access-token",
      error: "provider-secret test-code test-app-secret",
    }, { status: 500 });

    const response = await callback(callbackRequest(
      state,
      "test-code",
      "authorization_code",
      [statePair, existingSessionPair],
    ));
    assert.equal(response.headers.get("location"), "/?auth=error&reason=token_exchange_failed");
    assert.equal(response.headers.get("location")?.includes("test-code"), false);
    assert.equal(response.headers.get("location")?.includes("test-app-secret"), false);
    assert.equal(response.headers.get("location")?.includes("provider-secret"), false);
    assert.ok(findCookie(response, STATE_COOKIE_NAME));
    assert.equal(findCookie(response, SESSION_COOKIE_NAME), undefined);
  } finally {
    globalThis.fetch = originalFetch;
    restoreEnv();
  }
});

test("用户信息缺少 hash_id 时拒绝建立会话", async () => {
  try {
    configure();
    const { state, statePair } = await startLogin();
    globalThis.fetch = async (input) => {
      const url = String(input);
      if (url === "https://openapi.zhihu.com/access_token") {
        return Response.json({
        access_token: "test-access-token",
        token_type: "Bearer",
        expires_in: 7200,
      });
      }
      return Response.json({ uid: "9007199254740993", fullname: "不应回退 uid" });
    };

    const response = await callback(callbackRequest(state, "test-code", "authorization_code", [statePair]));
    assert.equal(response.headers.get("location"), "/?auth=error&reason=missing_hash_id");
    assert.ok(findCookie(response, STATE_COOKIE_NAME));
    assert.equal(findCookie(response, SESSION_COOKIE_NAME), undefined);
  } finally {
    globalThis.fetch = originalFetch;
    restoreEnv();
  }
});

test("/api/auth/me 无会话返回 user:null，非法会话同样拒绝", async () => {
  try {
    configure();
    const empty = await me(new Request("http://localhost/api/auth/me"));
    assert.equal(empty.status, 200);
    assert.equal(empty.headers.get("cache-control"), "no-store");
    assert.deepEqual(await empty.json(), { user: null });

    const invalid = await me(new Request("http://localhost/api/auth/me", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=invalid.value` },
    }));
    assert.equal(invalid.headers.get("cache-control"), "no-store");
    assert.deepEqual(await invalid.json(), { user: null });
  } finally {
    restoreEnv();
  }
});

test("登录与回调分别按 IP 做 20 次/分钟基础限流", async () => {
  try {
    configure();
    const loginIp = "auth-login-rate-limit";
    for (let index = 0; index < 20; index += 1) {
      const response = await login(new Request("http://localhost/api/auth/login", {
        headers: { "x-forwarded-for": loginIp },
      }));
      assert.equal(response.status, 302);
      assert.equal(response.headers.get("location")?.startsWith("https://openapi.zhihu.com/"), true);
    }
    const limitedLogin = await login(new Request("http://localhost/api/auth/login", {
      headers: { "x-forwarded-for": loginIp },
    }));
    assert.equal(limitedLogin.status, 302);
    assert.equal(limitedLogin.headers.get("location"), "/?auth=error&reason=rate_limited");

    const callbackIp = "auth-callback-rate-limit";
    for (let index = 0; index < 20; index += 1) {
      const response = await callback(new Request(
        "http://localhost/api/auth/callback?state=invalid&authorization_code=test-code",
        { headers: { "x-forwarded-for": callbackIp } },
      ));
      assert.equal(response.headers.get("location"), "/?auth=error&reason=invalid_state");
    }
    const limitedCallback = await callback(new Request(
      "http://localhost/api/auth/callback?state=invalid&authorization_code=test-code",
      { headers: { "x-forwarded-for": callbackIp } },
    ));
    assert.equal(limitedCallback.status, 302);
    assert.equal(limitedCallback.headers.get("location"), "/?auth=error&reason=rate_limited");
    assert.ok(findCookie(limitedCallback, STATE_COOKIE_NAME));
  } finally {
    restoreEnv();
  }
});

test("/api/auth/logout 只清除本站会话 Cookie 并返回 JSON", async () => {
  try {
    configure();
    const response = await logout(new Request("http://localhost/api/auth/logout", { method: "POST" }));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
    const cleared = findCookie(response, SESSION_COOKIE_NAME);
    assert.ok(cleared);
    assert.match(cleared, /Max-Age=0/);
    assert.match(cleared, /Path=\//);
    assert.match(cleared, /HttpOnly/);
    assert.match(cleared, /SameSite=Lax/);
  } finally {
    restoreEnv();
  }
});

test("/api/auth/logout 有 Origin 时校验同源，并考虑转发 Host/Proto", async () => {
  try {
    configure();
    const sameOrigin = await logout(new Request("http://localhost/api/auth/logout", {
      method: "POST",
      headers: { origin: "http://localhost" },
    }));
    assert.equal(sameOrigin.status, 200);
    assert.ok(findCookie(sameOrigin, SESSION_COOKIE_NAME));

    const forwarded = await logout(new Request("http://internal:3000/api/auth/logout", {
      method: "POST",
      headers: {
        origin: "https://public.example.com",
        "x-forwarded-host": "public.example.com",
        "x-forwarded-proto": "https",
      },
    }));
    assert.equal(forwarded.status, 200);
    assert.ok(findCookie(forwarded, SESSION_COOKIE_NAME));

    for (const origin of ["https://evil.example.com", "null", "not-a-url"]) {
      const response = await logout(new Request("http://localhost/api/auth/logout", {
        method: "POST",
        headers: { origin },
      }));
      assert.equal(response.status, 403);
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.deepEqual(response.headers.getSetCookie(), []);
    }

    const forwardedMismatch = await logout(new Request("http://internal:3000/api/auth/logout", {
      method: "POST",
      headers: {
        origin: "https://evil.example.com",
        "x-forwarded-host": "public.example.com",
        "x-forwarded-proto": "https",
      },
    }));
    assert.equal(forwardedMismatch.status, 403);
    assert.deepEqual(forwardedMismatch.headers.getSetCookie(), []);
  } finally {
    restoreEnv();
  }
});
