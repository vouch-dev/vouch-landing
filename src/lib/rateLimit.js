// Simple in-memory rate limiter for client-side guards.
// A real backend should enforce this in the database or edge function.

export function createRateLimiter({ limit = 5, windowMs = 60 * 60 * 1000 } = {}) {
  const buckets = new Map();
  return {
    allow(key, now = Date.now()) {
      const bucket = buckets.get(key) || [];
      const recent = bucket.filter((time) => now - time < windowMs);
      if (recent.length >= limit) {
        buckets.set(key, recent);
        return false;
      }
      recent.push(now);
      buckets.set(key, recent);
      return true;
    },
    reset(key) {
      buckets.delete(key);
    },
  };
}