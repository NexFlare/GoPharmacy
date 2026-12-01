// Simple in-memory limiter for login attempts. Good enough for a single server;
// move to the database or Redis if the app runs on several instances.

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export function hitRateLimit(key: string, limit: number, windowMs: number, now = Date.now()): { allowed: boolean; retryAfterMs: number } {
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterMs: 0 };
  }
  b.count++;
  if (b.count > limit) return { allowed: false, retryAfterMs: b.resetAt - now };
  return { allowed: true, retryAfterMs: 0 };
}

export function clearRateLimit(key: string) {
  buckets.delete(key);
}
