import { DEMO_PREFERENCES } from "@/lib/analysis/preferences";

export const dynamic = "force-dynamic";

/** L0 mock：不读写服务端状态，也不接受客户端传来的身份标识作为可信凭据。 */
export async function GET() {
  return Response.json({ preferences: DEMO_PREFERENCES, persisted: false });
}

export async function POST() {
  return Response.json(
    {
      preferences: DEMO_PREFERENCES,
      persisted: false,
      message: "L0 阶段不做服务端持久化；偏好仅存浏览器本地。",
    },
    { status: 200 },
  );
}
