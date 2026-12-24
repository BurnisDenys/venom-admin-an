type Bucket = {
  attempts: number[];
};

const globalForRateLimit = globalThis as unknown as {
  __venomRateLimits?: Map<string, Bucket>;
};

const buckets = globalForRateLimit.__venomRateLimits ?? new Map<string, Bucket>();
globalForRateLimit.__venomRateLimits = buckets;

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 5;

export function checkRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket) return { allowed: true, retryAfterSec: 0 };

  bucket.attempts = bucket.attempts.filter((ts) => now - ts < WINDOW_MS);
  if (bucket.attempts.length >= MAX_ATTEMPTS) {
    const oldest = bucket.attempts[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000));
    return { allowed: false, retryAfterSec };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordRateLimitFailure(key: string): void {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { attempts: [] };
  bucket.attempts = bucket.attempts.filter((ts) => now - ts < WINDOW_MS);
  bucket.attempts.push(now);
  buckets.set(key, bucket);
}

export function resetRateLimit(key: string): void {
  buckets.delete(key);
}
