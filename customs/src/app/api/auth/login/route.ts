/**
 * L2 挂钩占位：当前交付波次不实现观猹 / 知乎 OAuth 闭环。
 * 这里只如实返回「未启用」，绝不伪造授权成功或本站会话。
 */
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(
    {
      enabled: false,
      level: "L0",
      message:
        "当前停在 L0 免登录。L1 邮箱登录与 L2 观猹 / 知乎 OAuth 仅保留接口挂钩，见 docs/auth/README.md。",
    },
    { status: 501 },
  );
}
