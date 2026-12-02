/**
 * L2 回调占位：OAuth 成功 ≠ 本站已登录。未实现会话转换前，这里不下发任何凭据。
 */
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(
    {
      enabled: false,
      level: "L0",
      message:
        "回调未启用：本版本不做第三方授权到本站会话的转换，避免假登录。",
    },
    { status: 501 },
  );
}
