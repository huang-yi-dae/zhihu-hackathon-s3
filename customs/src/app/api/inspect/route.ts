import { inspectCopy } from "@/lib/analysis/inspect";
import {
  MAX_INSPECT_TEXT_LENGTH,
  isMarket,
  isPlatform,
} from "@/lib/analysis/types";

export const dynamic = "force-dynamic";

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const requestHits = new Map<string, { count: number; resetAt: number }>();

function getClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "unknown";
}

function consumeRateLimit(key: string): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const current = requestHits.get(key);
  if (!current || current.resetAt <= now) {
    requestHits.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { ok: true, retryAfter: 0 };
  }
  if (current.count >= RATE_LIMIT_MAX_REQUESTS) {
    return {
      ok: false,
      retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }
  current.count += 1;
  return { ok: true, retryAfter: 0 };
}

export async function POST(request: Request) {
  const rateLimit = consumeRateLimit(getClientKey(request));
  if (!rateLimit.ok) {
    return Response.json(
      { error: "rate_limited" },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const payload = body as {
    text?: unknown;
    market?: unknown;
    platform?: unknown;
    sampleId?: unknown;
  };

  if (!isMarket(payload.market)) {
    return Response.json({ error: "invalid_market" }, { status: 400 });
  }
  if (!isPlatform(payload.platform)) {
    return Response.json({ error: "invalid_platform" }, { status: 400 });
  }

  const text = typeof payload.text === "string" ? payload.text : "";
  const sampleId =
    typeof payload.sampleId === "string" && payload.sampleId.trim()
      ? payload.sampleId.trim()
      : undefined;

  if (!text.trim() && !sampleId) {
    return Response.json({ error: "empty_text" }, { status: 400 });
  }
  if (text.length > MAX_INSPECT_TEXT_LENGTH) {
    return Response.json(
      { error: "text_too_long", maxLength: MAX_INSPECT_TEXT_LENGTH },
      { status: 400 },
    );
  }

  try {
    const report = await inspectCopy({
      text,
      market: payload.market,
      platform: payload.platform,
      sampleId,
    });
    return Response.json(report);
  } catch (error) {
    const message = error instanceof Error ? error.message : "inspect_failed";
    const status = message === "empty_text" ? 400 : 500;
    console.warn(`[过海关][api/inspect] ${message}`);
    return Response.json({ error: message }, { status });
  }
}
