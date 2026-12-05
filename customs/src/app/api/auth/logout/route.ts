import { isSameOriginRequest } from "@/lib/auth/http";
import { SESSION_COOKIE_NAME, clearCookieHeader } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return Response.json(
      { error: "invalid_origin" },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  return Response.json(
    { ok: true },
    {
      headers: {
        "Cache-Control": "no-store",
        "Set-Cookie": clearCookieHeader(SESSION_COOKIE_NAME, request),
      },
    },
  );
}
