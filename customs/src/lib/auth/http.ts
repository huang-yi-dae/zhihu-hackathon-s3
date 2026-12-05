export function authRedirect(location: string, cookies: string[] = []): Response {
  const headers = new Headers({
    Location: location,
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
  });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 302, headers });
}

function firstHeaderValue(value: string | null): string {
  return value?.split(",")[0]?.trim() ?? "";
}

export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (origin === null) return true;
  if (!origin) return false;

  try {
    const requestUrl = new URL(request.url);
    const protocol = firstHeaderValue(request.headers.get("x-forwarded-proto")) ||
      requestUrl.protocol.slice(0, -1);
    const host = firstHeaderValue(request.headers.get("x-forwarded-host")) ||
      request.headers.get("host") ||
      requestUrl.host;
    const expectedOrigin = new URL(`${protocol}://${host}`).origin;
    return new URL(origin).origin === expectedOrigin;
  } catch {
    return false;
  }
}
