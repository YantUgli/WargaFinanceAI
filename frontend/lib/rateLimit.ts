export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimiterOptions {
  limit?: number;
  windowMs?: number;
  maxKeys?: number;
  now?: () => number;
}

interface WindowEntry {
  count: number;
  resetAt: number;
}

const DEFAULT_LIMIT = 20;
const DEFAULT_WINDOW_MS = 60_000;
const DEFAULT_MAX_KEYS = 5_000;

/**
 * Extracts the client IP from request headers (`x-forwarded-for` first entry,
 * then `x-real-ip`, else `"unknown"`).
 */
export function getClientIp(headers: Pick<Headers, "get">): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}

/**
 * Creates an in-memory fixed-window rate limiter with bounded key storage.
 * Note: state is per server instance; a shared store is needed when scaled horizontally.
 */
export function createRateLimiter(options: RateLimiterOptions = {}) {
  const limit = options.limit ?? DEFAULT_LIMIT;
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  const maxKeys = options.maxKeys ?? DEFAULT_MAX_KEYS;
  const now = options.now ?? Date.now;

  const store = new Map<string, WindowEntry>();

  const prune = (currentTime: number) => {
    for (const [key, entry] of store) {
      if (entry.resetAt <= currentTime) {
        store.delete(key);
      }
    }
    while (store.size >= maxKeys) {
      const oldestKey = store.keys().next().value;
      if (oldestKey === undefined) break;
      store.delete(oldestKey);
    }
  };

  const check = (key: string): RateLimitResult => {
    const currentTime = now();
    const existing = store.get(key);

    if (existing && existing.resetAt > currentTime) {
      if (existing.count >= limit) {
        const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - currentTime) / 1000));
        return { allowed: false, remaining: 0, retryAfterSeconds };
      }
      existing.count += 1;
      return {
        allowed: true,
        remaining: limit - existing.count,
        retryAfterSeconds: 0,
      };
    }

    if (existing) {
      store.delete(key);
    }

    if (store.size >= maxKeys) {
      prune(currentTime);
    }

    store.set(key, { count: 1, resetAt: currentTime + windowMs });
    return {
      allowed: true,
      remaining: limit - 1,
      retryAfterSeconds: 0,
    };
  };

  return {
    check,
    size: () => store.size,
  };
}

export const chatRateLimiter = createRateLimiter();
