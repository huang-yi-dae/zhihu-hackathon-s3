/** L0 登出：无服务端会话可清理，匿名身份由浏览器本地管理。 */
export const dynamic = "force-dynamic";

export async function POST() {
  return Response.json({
    ok: true,
    level: "L0",
    message: "当前无服务端会话；清除匿名身份请在「我的关册」中清空本机记录。",
  });
}
