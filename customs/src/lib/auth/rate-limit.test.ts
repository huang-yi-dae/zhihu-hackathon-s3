import test from "node:test";
import assert from "node:assert/strict";
import { FixedWindowRateLimiter, getClientIp } from "./rate-limit";

test("固定窗口限流允许 20 次，第 21 次返回 retryAfter", () => {
  let now = 1_000;
  const limiter = new FixedWindowRateLimiter(20, 60_000, () => now);
  for (let index = 0; index < 20; index += 1) {
    assert.deepEqual(limiter.consume("ip-1"), { ok: true, retryAfter: 0 });
  }
  assert.deepEqual(limiter.consume("ip-1"), { ok: false, retryAfter: 60 });
  assert.equal(limiter.consume("ip-2").ok, true);

  now += 60_000;
  assert.deepEqual(limiter.consume("ip-1"), { ok: true, retryAfter: 0 });
});

test("客户端 IP 读取首个转发地址并支持回退", () => {
  assert.equal(getClientIp(new Request("http://localhost", {
    headers: { "x-forwarded-for": "203.0.113.1, 10.0.0.1" },
  })), "203.0.113.1");
  assert.equal(getClientIp(new Request("http://localhost", {
    headers: { "x-real-ip": "203.0.113.2" },
  })), "203.0.113.2");
  assert.equal(getClientIp(new Request("http://localhost")), "unknown");
});
