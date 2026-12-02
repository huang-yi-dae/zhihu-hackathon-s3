import { inspectCopy } from "@/lib/analysis/inspect";
import { isMarket, isPlatform } from "@/lib/analysis/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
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
