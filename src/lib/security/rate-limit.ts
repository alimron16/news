export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

export interface RateLimiterStore {
  consume(
    key: string,
    limit: number,
    windowMs: number
  ): Promise<RateLimitResult>;
}

/**
 * In-memory sliding window rate limiter.
 * Structured behind RateLimiterStore so it can be swapped for Redis/Upstash
 * in multi-instance production deployments without changing callers.
 */
class InMemorySlidingWindowStore implements RateLimiterStore {
  private readonly hits = new Map<string, number[]>();
  private lastCleanup = Date.now();

  async consume(
    key: string,
    limit: number,
    windowMs: number
  ): Promise<RateLimitResult> {
    const now = Date.now();
    const windowStart = now - windowMs;

    this.maybeCleanup(now, windowMs);

    const existing = this.hits.get(key) ?? [];
    const recent = existing.filter((timestamp) => timestamp > windowStart);

    if (recent.length >= limit) {
      const oldestInWindow = recent[0] ?? now;
      const resetAt = oldestInWindow + windowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));

      this.hits.set(key, recent);
      return {
        allowed: false,
        limit,
        remaining: 0,
        resetAt,
        retryAfterSeconds,
      };
    }

    recent.push(now);
    this.hits.set(key, recent);

    const oldestInWindow = recent[0] ?? now;
    return {
      allowed: true,
      limit,
      remaining: Math.max(0, limit - recent.length),
      resetAt: oldestInWindow + windowMs,
      retryAfterSeconds: 0,
    };
  }

  private maybeCleanup(now: number, windowMs: number) {
    // Periodic cleanup every 10 minutes to prevent unbounded memory growth
    if (now - this.lastCleanup < 10 * 60 * 1000) return;
    this.lastCleanup = now;

    const cutoff = now - windowMs;
    for (const [key, timestamps] of this.hits.entries()) {
      const valid = timestamps.filter((t) => t > cutoff);
      if (valid.length === 0) {
        this.hits.delete(key);
      } else {
        this.hits.set(key, valid);
      }
    }
  }
}

const globalForRateLimit = globalThis as unknown as {
  rateLimiterStore: RateLimiterStore | undefined;
};

const store: RateLimiterStore =
  globalForRateLimit.rateLimiterStore ?? new InMemorySlidingWindowStore();

if (process.env.NODE_ENV !== "production") {
  globalForRateLimit.rateLimiterStore = store;
}

export async function checkRateLimit(options: {
  key: string;
  limit?: number;
  windowMs?: number;
}): Promise<RateLimitResult> {
  const limit = options.limit ?? 5;
  const windowMs = options.windowMs ?? 60 * 60 * 1000; // 1 hour
  return store.consume(options.key, limit, windowMs);
}

export function getClientIp(request: Request): string {
  const cfConnectingIp = request.headers.get("cf-connecting-ip");
  if (cfConnectingIp) return cfConnectingIp.trim();

  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();

  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }

  return "127.0.0.1";
}
