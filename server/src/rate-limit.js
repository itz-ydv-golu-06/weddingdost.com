/* In-memory rate limiter: a sliding window of timestamps per key. Good for one server process. */

const buckets = new Map();

export function rateLimit(key, limit, windowMs, now = Date.now()) {
  let hits = buckets.get(key);
  if (!hits) {
    hits = [];
    buckets.set(key, hits);
  }
  const cutoff = now - windowMs;
  while (hits.length && hits[0] <= cutoff) hits.shift();
  if (hits.length >= limit) {
    const retryAfterSec = Math.max(1, Math.ceil((hits[0] + windowMs - now) / 1000));
    return { ok: false, retryAfterSec };
  }
  hits.push(now);
  if (buckets.size > 10000) {
    for (const [k, list] of buckets) {
      if (!list.length || list[list.length - 1] <= cutoff) buckets.delete(k);
    }
  }
  return { ok: true, retryAfterSec: 0 };
}

export function resetRateLimits() {
  buckets.clear();
}
