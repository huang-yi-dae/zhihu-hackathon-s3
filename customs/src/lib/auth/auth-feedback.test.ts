import test from "node:test";
import assert from "node:assert/strict";
import { authNoticeFromLocation, clearAuthParams } from "./auth-feedback";
import type { AuthUser } from "./types";

const user: AuthUser = {
  sub: "hash-id-1",
  name: "测试审校员",
  avatarUrl: "https://example.com/avatar.jpg",
};

test("只有 /me 确认非空用户时才显示 auth=success 提示", () => {
  assert.match(authNoticeFromLocation("?auth=success", user), /登录成功/);
  assert.doesNotMatch(authNoticeFromLocation("?auth=success", null), /登录成功/);
});

test("error 提示支持 rate_limited，并在读取后清理临时参数", () => {
  assert.match(authNoticeFromLocation("?auth=error&reason=rate_limited", null), /频繁/);

  const url = new URL("https://example.com/?auth=error&reason=rate_limited&keep=1#section");
  assert.equal(clearAuthParams(url), true);
  assert.equal(url.search, "?keep=1");
  assert.equal(url.hash, "#section");
  assert.equal(clearAuthParams(url), false);
});
