export interface RateLimitResult {
  ok: boolean;
  retryAfter: number;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const forwardedIp = forwarded?.split(",")[0]?.trim();
  if (forwardedIp) return forwardedIp;
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export class FixedWindowRateLimiter {
  private readonly hits = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly now: () => number = () => Date.now(),
  ) {}

  consume(key: string): RateLimitResult {
    const now = this.now();
    if (this.hits.size >= 1000) {
      for (const [entryKey, entry] of this.hits) {
        if (entry.resetAt <= now) this.hits.delete(entryKey);
      }
    }

    const current = this.hits.get(key);
    if (!current || current.resetAt <= now) {
      this.hits.set(key, { count: 1, resetAt: now + this.windowMs });
      return { ok: true, retryAfter: 0 };
    }
    if (current.count >= this.limit) {
      return {
        ok: false,
        retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
      };
    }
    current.count += 1;
    return { ok: true, retryAfter: 0 };
  }
}
