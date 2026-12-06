import test from "node:test";
import assert from "node:assert/strict";
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  clearCookieHeader,
  createOAuthState,
  createSessionCookie,
  readCookie,
  readSession,
  verifyOAuthState,
} from "./session";

const ENV_KEYS = [
  "AUTH_SESSION_SECRET",
  "ZHIHU_OAUTH_APP_SECRET",
  "ZHIHU_ACCESS_SECRET",
  "APP_ENV",
  "NODE_ENV",
] as const;

const originalEnv = new Map(ENV_KEYS.map((key) => [key, process.env[key]]));

function restoreEnv() {
  for (const key of ENV_KEYS) {
    const value = originalEnv.get(key);
    if (value === undefined) delete process.env[key];
    else (process.env as Record<string, string | undefined>)[key] = value;
  }
}

function configure() {
  delete process.env.AUTH_SESSION_SECRET;
  process.env.ZHIHU_OAUTH_APP_SECRET = "test-app-secret";
  process.env.ZHIHU_ACCESS_SECRET = "unrelated-access-secret";
  process.env.APP_ENV = "test";
  Object.assign(process.env, { NODE_ENV: "test" });
}

function requestWithCookie(value: string, url = "http://localhost/api/auth/me"): Request {
  return new Request(url, { headers: { cookie: value } });
}

function cookiePair(header: string, name: string): string {
  const prefix = `${name}=`;
  const part = header.split(";").find((item) => item.trim().startsWith(prefix));
  assert.ok(part, `missing ${name} cookie`);
  return part.trim();
}

const user = {
  sub: "hash-id-1",
  name: "测试审校员",
  avatarUrl: "https://example.com/avatar.jpg",
};

test("会话 Cookie 签名可验证，篡改后拒绝", () => {
  try {
    configure();
    const cookie = createSessionCookie(user, requestWithCookie(""));
    assert.ok(cookie);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);
    assert.match(cookie, /Path=\//);
    assert.match(cookie, /Max-Age=604800/);

    const pair = cookiePair(cookie, SESSION_COOKIE_NAME);
    assert.deepEqual(readSession(requestWithCookie(pair)), user);

    // Base64URL 末位可能存在未使用的比特，改末字符不一定改变解码字节。
    // 篡改签名首个字符，确保签名内容发生确定性变化。
    const signatureStart = pair.lastIndexOf(".") + 1;
    const tampered = `${pair.slice(0, signatureStart)}${pair[signatureStart] === "A" ? "B" : "A"}${pair.slice(signatureStart + 1)}`;
    assert.equal(readSession(requestWithCookie(tampered)), null);
  } finally {
    restoreEnv();
  }
});

test("会话签名密钥不复用 ZHIHU_ACCESS_SECRET，且应用密钥变化会使旧会话失效", () => {
  try {
    configure();
    const cookie = createSessionCookie(user, requestWithCookie(""));
    assert.ok(cookie);
    const pair = cookiePair(cookie, SESSION_COOKIE_NAME);

    process.env.ZHIHU_ACCESS_SECRET = "changed-access-secret";
    assert.deepEqual(readSession(requestWithCookie(pair)), user);

    process.env.ZHIHU_OAUTH_APP_SECRET = "changed-app-secret";
    assert.equal(readSession(requestWithCookie(pair)), null);
  } finally {
    restoreEnv();
  }
});

test("AUTH_SESSION_SECRET 配置后用于会话签名", () => {
  try {
    configure();
    process.env.AUTH_SESSION_SECRET = "dedicated-session-secret";
    const cookie = createSessionCookie(user, requestWithCookie(""));
    assert.ok(cookie);
    const pair = cookiePair(cookie, SESSION_COOKIE_NAME);

    process.env.ZHIHU_OAUTH_APP_SECRET = "changed-app-secret";
    assert.deepEqual(readSession(requestWithCookie(pair)), user);
  } finally {
    restoreEnv();
  }
});

test("HTTPS、APP_ENV=production 或 NODE_ENV=production 的会话 Cookie 带 Secure", () => {
  try {
    configure();
    const httpsCookie = createSessionCookie(
      user,
      requestWithCookie("", "https://example.com/api/auth/me"),
    );
    assert.ok(httpsCookie);
    assert.match(httpsCookie, /; Secure/);

    process.env.APP_ENV = "production";
    const appProductionCookie = createSessionCookie(user, requestWithCookie(""));
    assert.ok(appProductionCookie);
    assert.match(appProductionCookie, /; Secure/);

    process.env.APP_ENV = "test";
    Object.assign(process.env, { NODE_ENV: "production" });
    const nodeProductionCookie = createSessionCookie(user, requestWithCookie(""));
    assert.ok(nodeProductionCookie);
    assert.match(nodeProductionCookie, /; Secure/);
  } finally {
    restoreEnv();
  }
});

test("readCookie 遇到重复同名 Cookie 时拒绝读取", () => {
  assert.equal(
    readCookie(requestWithCookie(`${SESSION_COOKIE_NAME}=one; ${SESSION_COOKIE_NAME}=two`), SESSION_COOKIE_NAME),
    null,
  );
  assert.equal(
    readCookie(requestWithCookie(`other=one; ${SESSION_COOKIE_NAME}=two`), SESSION_COOKIE_NAME),
    "two",
  );
});

test("AuthUser 字段有长度上限，头像只允许空值或 HTTPS", () => {
  try {
    configure();
    const request = requestWithCookie("");
    assert.ok(createSessionCookie({ ...user, avatarUrl: "" }, request));
    assert.ok(createSessionCookie({
      ...user,
      sub: "s".repeat(128),
      name: "n".repeat(256),
      avatarUrl: `https://example.com/${"a".repeat(2048 - "https://example.com/".length)}`,
    }, request));

    assert.equal(createSessionCookie({ ...user, sub: "s".repeat(129) }, request), null);
    assert.equal(createSessionCookie({ ...user, name: "n".repeat(257) }, request), null);
    assert.equal(createSessionCookie({
      ...user,
      avatarUrl: `https://example.com/${"a".repeat(2048)}`,
    }, request), null);
    assert.equal(createSessionCookie({ ...user, avatarUrl: "http://example.com/avatar.jpg" }, request), null);
    assert.equal(createSessionCookie({ ...user, avatarUrl: "javascript:alert(1)" }, request), null);
  } finally {
    restoreEnv();
  }
});

test("state Cookie 签名绑定浏览器，10 分钟有效，且 query state 必须一致", (t) => {
  try {
    configure();
    const created = createOAuthState(requestWithCookie(""));
    assert.ok(created);
    assert.equal(created.state.length >= 32, true);
    assert.match(created.cookie, /HttpOnly/);
    assert.match(created.cookie, /SameSite=Lax/);
    assert.match(created.cookie, /Max-Age=600/);

    const pair = cookiePair(created.cookie, STATE_COOKIE_NAME);
    assert.equal(verifyOAuthState(requestWithCookie(pair), created.state), true);
    assert.equal(verifyOAuthState(requestWithCookie(pair), "different-state"), false);
    assert.equal(verifyOAuthState(requestWithCookie(""), created.state), false);

    const now = Date.now();
    t.mock.method(Date, "now", () => now + 601_000);
    assert.equal(verifyOAuthState(requestWithCookie(pair), created.state), false);
  } finally {
    restoreEnv();
  }
});

test("会话与 state 使用域分离密钥，不能互相冒充", () => {
  try {
    configure();
    const session = createSessionCookie(user, requestWithCookie(""));
    const state = createOAuthState(requestWithCookie(""));
    assert.ok(session);
    assert.ok(state);

    const sessionPair = cookiePair(session, SESSION_COOKIE_NAME);
    const statePair = cookiePair(state.cookie, STATE_COOKIE_NAME);
    assert.equal(verifyOAuthState(requestWithCookie(sessionPair), state.state), false);
    assert.equal(readSession(requestWithCookie(statePair)), null);
  } finally {
    restoreEnv();
  }
});

test("清除 Cookie 保留路径与安全属性，并设置 Max-Age=0", () => {
  try {
    configure();
    const cleared = clearCookieHeader(
      SESSION_COOKIE_NAME,
      requestWithCookie("", "https://example.com/api/auth/logout"),
    );
    assert.match(cleared, /^customs_session=/);
    assert.match(cleared, /Max-Age=0/);
    assert.match(cleared, /Path=\//);
    assert.match(cleared, /HttpOnly/);
    assert.match(cleared, /SameSite=Lax/);
    assert.match(cleared, /; Secure/);
  } finally {
    restoreEnv();
  }
});
