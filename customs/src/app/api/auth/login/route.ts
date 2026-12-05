import { buildAuthorizationUrl, getOAuthConfig } from "@/lib/auth/config";
import { authRedirect } from "@/lib/auth/http";
import { FixedWindowRateLimiter, getClientIp } from "@/lib/auth/rate-limit";
import { createOAuthState } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const loginRateLimiter = new FixedWindowRateLimiter(20, 60_000);

export async function GET(request: Request) {
  if (!loginRateLimiter.consume(getClientIp(request)).ok) {
    return authRedirect("/?auth=error&reason=rate_limited");
  }

  const config = getOAuthConfig();
  if (!config) {
    return authRedirect("/?auth=error&reason=not_configured");
  }

  const state = createOAuthState(request);
  if (!state) {
    return authRedirect("/?auth=error&reason=session_failed");
  }

  return authRedirect(buildAuthorizationUrl(config, state.state), [state.cookie]);
}
