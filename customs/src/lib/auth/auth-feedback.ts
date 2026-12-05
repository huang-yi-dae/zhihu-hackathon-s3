import type { AuthUser } from "./types";

const ERROR_MESSAGES: Record<string, string> = {
  not_configured: "知乎登录尚未配置，免登录主路径不受影响。",
  invalid_state: "知乎登录状态已失效，请重新登录。",
  missing_code: "知乎授权未返回授权码，请重新登录。",
  invalid_code: "知乎授权码无效，请重新登录。",
  token_exchange_failed: "知乎授权换取令牌失败，请稍后重试。",
  user_fetch_failed: "知乎用户信息读取失败，请稍后重试。",
  missing_hash_id: "知乎账号缺少稳定标识，暂时无法建立本站会话。",
  session_failed: "本站会话建立失败，请稍后重试。",
  rate_limited: "知乎登录请求过于频繁，请稍后重试；免登录主路径不受影响。",
};

export function authNoticeFromLocation(search: string, user: AuthUser | null): string {
  const params = new URLSearchParams(search);
  if (params.get("auth") === "success") {
    return user
      ? "知乎登录成功；关册仍只保存在本机。"
      : "知乎登录状态未确认，请重新登录。";
  }
  if (params.get("auth") === "error") {
    return ERROR_MESSAGES[params.get("reason") ?? ""] ??
      "知乎登录未完成，请重试；免登录主路径不受影响。";
  }
  return "";
}

export function clearAuthParams(url: URL): boolean {
  let changed = false;
  if (url.searchParams.has("auth")) {
    url.searchParams.delete("auth");
    changed = true;
  }
  if (url.searchParams.has("reason")) {
    url.searchParams.delete("reason");
    changed = true;
  }
  return changed;
}
