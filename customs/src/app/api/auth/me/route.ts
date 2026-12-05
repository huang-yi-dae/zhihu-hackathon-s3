import { readSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return Response.json(
    { user: readSession(request) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
