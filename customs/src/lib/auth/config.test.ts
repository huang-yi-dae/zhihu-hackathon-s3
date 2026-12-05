import test from "node:test";
import assert from "node:assert/strict";
import { buildAuthorizationUrl, getOAuthConfig } from "./config";

const ENV_KEYS = [
  "ZHIHU_OAUTH_APP_ID",
  "ZHIHU_OAUTH_APP_SECRET",
  "ZHIHU_OAUTH_REDIRECT_URI",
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
  process.env.ZHIHU_OAUTH_APP_ID = "test-app-id";
  process.env.ZHIHU_OAUTH_APP_SECRET = "test-app-secret";
  process.env.ZHIHU_OAUTH_REDIRECT_URI = "http://localhost:3000/api/auth/callback";
  process.env.APP_ENV = "test";
  Object.assign(process.env, { NODE_ENV: "test" });
}

test("OAuth 配置缺少任一必填变量时返回 null", () => {
  try {
    delete process.env.ZHIHU_OAUTH_APP_ID;
    delete process.env.ZHIHU_OAUTH_APP_SECRET;
    delete process.env.ZHIHU_OAUTH_REDIRECT_URI;
    assert.equal(getOAuthConfig(), null);

    configure();
    delete process.env.ZHIHU_OAUTH_APP_SECRET;
    assert.equal(getOAuthConfig(), null);
  } finally {
    restoreEnv();
  }
});

test("授权 URL 只包含协议字段，不添加 scope 或 PKCE", () => {
  try {
    configure();
    const config = getOAuthConfig();
    assert.ok(config);

    const url = new URL(buildAuthorizationUrl(config, "state-123"));
    assert.equal(url.origin, "https://openapi.zhihu.com");
    assert.equal(url.pathname, "/authorize");
    assert.deepEqual(Object.fromEntries(url.searchParams), {
      redirect_uri: "http://localhost:3000/api/auth/callback",
      app_id: "test-app-id",
      response_type: "code",
      state: "state-123",
    });
    assert.equal(url.searchParams.has("scope"), false);
    assert.equal(url.searchParams.has("code_challenge"), false);
  } finally {
    restoreEnv();
  }
});

test("redirect_uri 不是绝对 HTTP(S) 地址时拒绝配置", () => {
  try {
    configure();
    process.env.ZHIHU_OAUTH_REDIRECT_URI = "/api/auth/callback";
    assert.equal(getOAuthConfig(), null);
  } finally {
    restoreEnv();
  }
});

test("生产环境强制 redirect_uri 使用 HTTPS", () => {
  try {
    configure();
    process.env.APP_ENV = "production";
    assert.equal(getOAuthConfig(), null);

    process.env.APP_ENV = "test";
    Object.assign(process.env, { NODE_ENV: "production" });
    assert.equal(getOAuthConfig(), null);

    process.env.ZHIHU_OAUTH_REDIRECT_URI = "https://example.com/api/auth/callback";
    assert.deepEqual(getOAuthConfig(), {
      appId: "test-app-id",
      appSecret: "test-app-secret",
      redirectUri: "https://example.com/api/auth/callback",
    });
  } finally {
    restoreEnv();
  }
});

test("redirect_uri 禁止 credentials 与 hash", () => {
  try {
    configure();
    process.env.ZHIHU_OAUTH_REDIRECT_URI = "https://user@example.com/api/auth/callback";
    assert.equal(getOAuthConfig(), null);

    process.env.ZHIHU_OAUTH_REDIRECT_URI = "https://example.com/api/auth/callback#fragment";
    assert.equal(getOAuthConfig(), null);

    process.env.ZHIHU_OAUTH_REDIRECT_URI = "https://example.com/api/auth/callback#";
    assert.equal(getOAuthConfig(), null);
  } finally {
    restoreEnv();
  }
});

test("OAuth 配置字段有合理长度上限", () => {
  try {
    configure();
    process.env.ZHIHU_OAUTH_APP_ID = "a".repeat(128);
    process.env.ZHIHU_OAUTH_APP_SECRET = "s".repeat(512);
    process.env.ZHIHU_OAUTH_REDIRECT_URI = `https://example.com/${"r".repeat(2048 - "https://example.com/".length)}`;
    assert.ok(getOAuthConfig());

    process.env.ZHIHU_OAUTH_APP_ID = "a".repeat(129);
    assert.equal(getOAuthConfig(), null);

    process.env.ZHIHU_OAUTH_APP_ID = "test-app-id";
    process.env.ZHIHU_OAUTH_APP_SECRET = "s".repeat(513);
    assert.equal(getOAuthConfig(), null);

    process.env.ZHIHU_OAUTH_APP_SECRET = "test-app-secret";
    process.env.ZHIHU_OAUTH_REDIRECT_URI = `https://example.com/${"r".repeat(2048)}`;
    assert.equal(getOAuthConfig(), null);
  } finally {
    restoreEnv();
  }
});
