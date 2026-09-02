type RateLimitEntry = {
  count: number;
  resetTime: number;
};

const SLIDING_WINDOW_MS = 60_000;

export class RateLimiter {
  private store: Map<string, RateLimitEntry> = new Map();
  private interval: NodeJS.Timeout;

  constructor(private maxRequests: number = 10) {
    this.interval = setInterval(() => this.cleanup(), SLIDING_WINDOW_MS);
    if (globalThis.process?.env?.NODE_ENV !== 'test') {
      this.interval.unref?.();
    }
  }

  check(identifier: string): { allowed: boolean; remaining: number; retryAfterMs: number } {
    const now = Date.now();
    const entry = this.store.get(identifier);

    if (!entry || now > entry.resetTime) {
      const resetTime = now + SLIDING_WINDOW_MS;
      this.store.set(identifier, { count: 1, resetTime });
      return { allowed: true, remaining: this.maxRequests - 1, retryAfterMs: 0 };
    }

    if (entry.count >= this.maxRequests) {
      const retryAfterMs = Math.max(0, entry.resetTime - now);
      return { allowed: false, remaining: 0, retryAfterMs };
    }

    entry.count += 1;
    return { allowed: true, remaining: this.maxRequests - entry.count, retryAfterMs: 0 };
  }

  private cleanup() {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.resetTime) {
        this.store.delete(key);
      }
    }
  }

  destroy() {
    clearInterval(this.interval);
    this.store.clear();
  }
}

export const authRateLimiter = new RateLimiter(process.env.NODE_ENV === 'development' ? 100 : 5);
export const searchRateLimiter = new RateLimiter(process.env.NODE_ENV === 'development' ? 200 : 30);

export function getClientIdentifier(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0].trim() : 'anonymous';
  return ip;
}
