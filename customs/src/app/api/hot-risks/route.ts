import { fetchHotRisks, isZhihuCliEnabled } from "@/lib/zhihu/client";

export const dynamic = "force-dynamic";

export async function GET() {
  const items = await fetchHotRisks();
  return Response.json({
    items,
    source: isZhihuCliEnabled() ? "cli" : "mock",
  });
}
