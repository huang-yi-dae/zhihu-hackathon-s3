export const ZHIHU_AUTHORIZE_URL = "https://openapi.zhihu.com/authorize";

export interface OAuthConfig {
  appId: string;
  appSecret: string;
  redirectUri: string;
}

export const OAUTH_CONFIG_LIMITS = {
  appId: 128,
  appSecret: 512,
  redirectUri: 2048,
} as const;

function readEnv(name: string): string {
  return process.env[name]?.trim() ?? "";
}

function isProductionEnvironment(): boolean {
  return process.env.APP_ENV === "production" || process.env.NODE_ENV === "production";
}

function isValidRedirectUri(value: string): boolean {
  if (value.length > OAUTH_CONFIG_LIMITS.redirectUri || value.includes("#")) return false;
  try {
    const url = new URL(value);
    if (url.username || url.password || url.hash) return false;
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    return !isProductionEnvironment() || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** 只读取 OAuth 专用变量；ZHIHU_ACCESS_SECRET 与登录配置无关。 */
export function getOAuthConfig(): OAuthConfig | null {
  const appId = readEnv("ZHIHU_OAUTH_APP_ID");
  const appSecret = readEnv("ZHIHU_OAUTH_APP_SECRET");
  const redirectUri = readEnv("ZHIHU_OAUTH_REDIRECT_URI");
  if (
    !appId ||
    appId.length > OAUTH_CONFIG_LIMITS.appId ||
    !appSecret ||
    appSecret.length > OAUTH_CONFIG_LIMITS.appSecret ||
    !isValidRedirectUri(redirectUri)
  ) {
    return null;
  }
  return { appId, appSecret, redirectUri };
}

/** 按 2026-12-05 已确认协议构造授权 URL；不添加 scope 或 PKCE。 */
export function buildAuthorizationUrl(config: OAuthConfig, state: string): string {
  const url = new URL(ZHIHU_AUTHORIZE_URL);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("app_id", config.appId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("state", state);
  return url.toString();
}
