/**
 * Pluggable sliding-window rate limiter.
 * Defaults to bounded in-memory storage; inject a Redis-backed store
 * (`{ increment(key, windowMs) => Promise<{ count, resetAt }> }`) for multi-replica production.
 */
export function createRateLimiter({ windowMs = 60_000, max = 20, maxKeys = 2000, store = null } = {}) {
  const buckets = new Map();

  async function check(key) {
    const now = Date.now();
    if (store?.increment) {
      const result = await store.increment(key, windowMs);
      const count = Number(result?.count ?? 1);
      const resetAt = Number(result?.resetAt ?? (now + windowMs));
      return { allowed: count <= max, count, limit: max, remaining: Math.max(0, max - count), resetAt };
    }
    const record = buckets.get(key);
    const active = record && now < record.resetAt ? record : { count: 0, resetAt: now + windowMs };
    active.count += 1;
    buckets.set(key, active);
    if (buckets.size > maxKeys) {
      for (const [k, v] of buckets) {
        if (now >= v.resetAt) buckets.delete(k);
      }
    }
    return {
      allowed: active.count <= max,
      count: active.count,
      limit: max,
      remaining: Math.max(0, max - active.count),
      resetAt: active.resetAt
    };
  }

  return { check };
}
