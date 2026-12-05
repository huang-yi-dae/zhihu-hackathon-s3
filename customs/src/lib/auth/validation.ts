import type { AuthUser } from "./types";

export const AUTH_USER_LIMITS = {
  sub: 128,
  name: 256,
  avatarUrl: 2048,
} as const;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export function isAuthUser(value: unknown): value is AuthUser {
  if (!isRecord(value)) return false;
  return (
    typeof value.sub === "string" &&
    value.sub.trim().length > 0 &&
    value.sub.length <= AUTH_USER_LIMITS.sub &&
    typeof value.name === "string" &&
    value.name.length <= AUTH_USER_LIMITS.name &&
    typeof value.avatarUrl === "string" &&
    value.avatarUrl.length <= AUTH_USER_LIMITS.avatarUrl &&
    (value.avatarUrl === "" || isHttpsUrl(value.avatarUrl))
  );
}
