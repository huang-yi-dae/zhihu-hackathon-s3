import { getOAuthConfig } from "@/lib/auth/config";
import { authRedirect } from "@/lib/auth/http";
import { FixedWindowRateLimiter, getClientIp } from "@/lib/auth/rate-limit";
import {
  STATE_COOKIE_NAME,
  clearCookieHeader,
  createSessionCookie,
  verifyOAuthState,
} from "@/lib/auth/session";
import { exchangeCodeForToken, fetchZhihuUser } from "@/lib/auth/zhihu-oauth";

export const dynamic = "force-dynamic";

const MAX_AUTHORIZATION_CODE_LENGTH = 2048;
const callbackRateLimiter = new FixedWindowRateLimiter(20, 60_000);

export async function GET(request: Request) {
  const url = new URL(request.url);
  const clearState = clearCookieHeader(STATE_COOKIE_NAME, request);
  const fail = (reason: string) => authRedirect(`/?auth=error&reason=${reason}`, [clearState]);

  if (!callbackRateLimiter.consume(getClientIp(request)).ok) {
    return fail("rate_limited");
  }

  if (!verifyOAuthState(request, url.searchParams.get("state"))) {
    return fail("invalid_state");
  }

  const codes = url.searchParams.getAll("authorization_code");
  if (codes.length === 0) return fail("missing_code");
  if (codes.length !== 1) return fail("invalid_code");
  const code = codes[0].trim();
  if (!code) return fail("missing_code");
  if (code.length > MAX_AUTHORIZATION_CODE_LENGTH) return fail("invalid_code");

  const config = getOAuthConfig();
  if (!config) return fail("not_configured");

  let accessToken: string;
  try {
    accessToken = await exchangeCodeForToken(config, code);
  } catch {
    return fail("token_exchange_failed");
  }

  let user;
  try {
    user = await fetchZhihuUser(accessToken);
  } catch {
    return fail("user_fetch_failed");
  }
  if (!user) return fail("missing_hash_id");

  const sessionCookie = createSessionCookie(user, request);
  if (!sessionCookie) return fail("session_failed");

  return authRedirect("/?auth=success", [clearState, sessionCookie]);
}
