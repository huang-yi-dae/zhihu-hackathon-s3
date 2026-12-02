import { samples } from "@/lib/data/samples";

export const dynamic = "force-static";

export async function GET() {
  return Response.json({ samples });
}
