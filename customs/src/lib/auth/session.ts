import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { AuthUser } from "./types";
import { isAuthUser, isRecord } from "./validation";

export const SESSION_COOKIE_NAME = "customs_session";
export const STATE_COOKIE_NAME = "customs_oauth_state";

const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
const STATE_TTL_SECONDS = 10 * 60;
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;

interface SessionPayload extends AuthUser {
  iat: number;
  exp: number;
}

interface StatePayload {
  state: string;
  iat: number;
  exp: number;
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  let value: string | null = null;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() !== name) continue;
    if (value !== null) return null;
    value = part.slice(separator + 1).trim();
  }
  return value;
}

function getRootSecret(): string | null {
  const dedicated = process.env.AUTH_SESSION_SECRET?.trim();
  if (dedicated) return dedicated;
  const appSecret = process.env.ZHIHU_OAUTH_APP_SECRET?.trim();
  return appSecret || null;
}

function getSigningKey(purpose: "session" | "oauth-state"): Buffer | null {
  const rootSecret = getRootSecret();
  if (!rootSecret) return null;
  return createHmac("sha256", rootSecret)
    .update(`customs/auth/${purpose}/v1`)
    .digest();
}

function signPayload(payload: unknown, key: Buffer): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = createHmac("sha256", key).update(encoded).digest().toString("base64url");
  return `${encoded}.${signature}`;
}

function verifyPayload(token: string, key: Buffer): unknown | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!BASE64URL_PATTERN.test(encoded) || !BASE64URL_PATTERN.test(signature)) return null;

  const expected = createHmac("sha256", key).update(encoded).digest();
  const provided = Buffer.from(signature, "base64url");
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) return null;

  try {
    return JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as unknown;
  } catch {
    return null;
  }
}

function constantTimeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left, "utf8");
  const rightBuffer = Buffer.from(right, "utf8");
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function isFreshPayload(value: unknown, ttlSeconds: number): value is { iat: number; exp: number } {
  if (!isRecord(value)) return false;
  if (typeof value.iat !== "number" || !Number.isFinite(value.iat)) return false;
  if (typeof value.exp !== "number" || !Number.isFinite(value.exp)) return false;
  const now = Math.floor(Date.now() / 1000);
  return value.iat <= now + 60 && value.exp > now && value.exp <= value.iat + ttlSeconds;
}

function isSecureRequest(request: Request): boolean {
  if (process.env.APP_ENV === "production" || process.env.NODE_ENV === "production") return true;
  if (new URL(request.url).protocol === "https:") return true;
  return request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https";
}

function formatCookie(
  name: string,
  value: string,
  maxAgeSeconds: number,
  request: Request,
): string {
  const attributes = [
    `${name}=${value}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isSecureRequest(request)) attributes.push("Secure");
  return attributes.join("; ");
}

export function clearCookieHeader(name: string, request: Request): string {
  return `${formatCookie(name, "", 0, request)}; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

export function createSessionCookie(user: AuthUser, request: Request): string | null {
  const key = getSigningKey("session");
  if (!key || !isAuthUser(user)) return null;
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: user.sub,
    name: user.name,
    avatarUrl: user.avatarUrl,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  return formatCookie(
    SESSION_COOKIE_NAME,
    signPayload(payload, key),
    SESSION_TTL_SECONDS,
    request,
  );
}

export function readSession(request: Request): AuthUser | null {
  const token = readCookie(request, SESSION_COOKIE_NAME);
  const key = getSigningKey("session");
  if (!token || !key) return null;
  const payload = verifyPayload(token, key);
  if (!isFreshPayload(payload, SESSION_TTL_SECONDS) || !isAuthUser(payload)) return null;
  return { sub: payload.sub, name: payload.name, avatarUrl: payload.avatarUrl };
}

export function createOAuthState(request: Request): { state: string; cookie: string } | null {
  const key = getSigningKey("oauth-state");
  if (!key) return null;
  const state = randomBytes(32).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const payload: StatePayload = {
    state,
    iat: now,
    exp: now + STATE_TTL_SECONDS,
  };
  return {
    state,
    cookie: formatCookie(
      STATE_COOKIE_NAME,
      signPayload(payload, key),
      STATE_TTL_SECONDS,
      request,
    ),
  };
}

export function verifyOAuthState(request: Request, queryState: string | null): boolean {
  const token = readCookie(request, STATE_COOKIE_NAME);
  const key = getSigningKey("oauth-state");
  if (!token || !key || !queryState) return false;
  const payload = verifyPayload(token, key);
  if (!isFreshPayload(payload, STATE_TTL_SECONDS)) return false;
  const state = (payload as Record<string, unknown>).state;
  if (typeof state !== "string" || !state) return false;
  return constantTimeEqual(state, queryState);
}
