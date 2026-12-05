import type { OAuthConfig } from "./config";
import type { AuthUser } from "./types";
import { AUTH_USER_LIMITS, isHttpsUrl, isRecord } from "./validation";

const TOKEN_URL = "https://openapi.zhihu.com/access_token";
const USER_URL = "https://openapi.zhihu.com/user";
const OAUTH_TIMEOUT_MS = 10_000;

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** 服务端换 token；HTTP、JSON、Bearer 类型、正数有效期与非空 access_token 必须同时通过。 */
export async function exchangeCodeForToken(
  config: OAuthConfig,
  code: string,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<string> {
  try {
    const body = new URLSearchParams({
      app_id: config.appId,
      app_key: config.appSecret,
      grant_type: "authorization_code",
      redirect_uri: config.redirectUri,
      code,
    });
    const response = await fetchImpl(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(OAUTH_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error("token_exchange_failed");
    const payload: unknown = await response.json();
    if (!isRecord(payload)) throw new Error("token_exchange_failed");
    const accessToken = asString(payload.access_token);
    const tokenType = asString(payload.token_type);
    const expiresIn = payload.expires_in;
    if (
      !accessToken ||
      tokenType.toLowerCase() !== "bearer" ||
      typeof expiresIn !== "number" ||
      !Number.isFinite(expiresIn) ||
      expiresIn <= 0
    ) {
      throw new Error("token_exchange_failed");
    }
    return accessToken;
  } catch {
    throw new Error("token_exchange_failed");
  }
}

/** 拉取知乎用户；hash_id 是唯一稳定 sub，缺失时返回 null。 */
export async function fetchZhihuUser(
  accessToken: string,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<AuthUser | null> {
  try {
    const response = await fetchImpl(USER_URL, {
      method: "GET",
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(OAUTH_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error("user_fetch_failed");
    const payload: unknown = await response.json();
    if (!isRecord(payload)) throw new Error("user_fetch_failed");
    if (payload.hash_id === undefined || payload.hash_id === null) return null;
    if (typeof payload.hash_id !== "string") throw new Error("user_fetch_failed");
    const sub = payload.hash_id.trim();
    if (!sub) return null;
    if (sub.length > AUTH_USER_LIMITS.sub) throw new Error("user_fetch_failed");

    if (payload.fullname !== undefined && typeof payload.fullname !== "string") {
      throw new Error("user_fetch_failed");
    }
    const name = asString(payload.fullname) || "知乎用户";
    if (name.length > AUTH_USER_LIMITS.name) throw new Error("user_fetch_failed");

    if (payload.avatar_path !== undefined && typeof payload.avatar_path !== "string") {
      throw new Error("user_fetch_failed");
    }
    const avatarUrl = asString(payload.avatar_path);
    if (
      avatarUrl.length > AUTH_USER_LIMITS.avatarUrl ||
      (avatarUrl !== "" && !isHttpsUrl(avatarUrl))
    ) {
      throw new Error("user_fetch_failed");
    }

    return { sub, name, avatarUrl };
  } catch {
    throw new Error("user_fetch_failed");
  }
}
