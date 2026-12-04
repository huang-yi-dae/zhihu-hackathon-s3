import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "./route";
import { MAX_INSPECT_TEXT_LENGTH } from "../../../lib/analysis/types";

function inspectRequest(body: unknown, ip: string): Request {
  return new Request("http://localhost/api/inspect", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

test("服务端拒绝超过 2000 字的文案", async () => {
  const response = await POST(
    inspectRequest(
      { text: "a".repeat(MAX_INSPECT_TEXT_LENGTH + 1), market: "jp", platform: "brand" },
      "length-test",
    ),
  );
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: "text_too_long",
    maxLength: MAX_INSPECT_TEXT_LENGTH,
  });
});

test("非法 JSON 返回 400", async () => {
  const response = await POST(
    new Request("http://localhost/api/inspect", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "json-test" },
      body: "{",
    }),
  );
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "invalid_json" });
});

test("同一 IP 超过 20 次/分钟后返回 429", async () => {
  const ip = "rate-limit-test";
  for (let index = 0; index < 20; index += 1) {
    const response = await POST(inspectRequest({}, ip));
    assert.equal(response.status, 400);
  }
  const response = await POST(inspectRequest({}, ip));
  assert.equal(response.status, 429);
  assert.deepEqual(await response.json(), { error: "rate_limited" });
  assert.ok(Number(response.headers.get("retry-after")) > 0);
});
