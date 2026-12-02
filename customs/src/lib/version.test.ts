import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PRODUCT_VERSION } from "./version";

test("PRODUCT_VERSION 与 package.json version 一致", () => {
  const pkg = JSON.parse(
    readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
  ) as { version: string };
  assert.equal(pkg.version, PRODUCT_VERSION);
});
