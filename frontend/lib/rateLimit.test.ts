import { describe, expect, it } from "vitest";
import { createRateLimiter, getClientIp } from "./rateLimit";

describe("getClientIp", () => {
  it("uses the first entry from x-forwarded-for", () => {
    const headers = new Headers({
      "x-forwarded-for": "203.0.113.10, 10.0.0.1, 10.0.0.2",
      "x-real-ip": "198.51.100.5",
    });
    expect(getClientIp(headers)).toBe("203.0.113.10");
  });

  it("falls back to x-real-ip when x-forwarded-for is absent or blank", () => {
    expect(getClientIp(new Headers({ "x-real-ip": " 198.51.100.5 " }))).toBe("198.51.100.5");
    expect(getClientIp(new Headers({ "x-forwarded-for": " , ", "x-real-ip": "198.51.100.5" }))).toBe("198.51.100.5");
  });

  it("returns unknown when no IP headers are present", () => {
    expect(getClientIp(new Headers())).toBe("unknown");
  });
});

describe("createRateLimiter", () => {
  it("allows requests under and up to the limit", () => {
    let time = 1_000_000;
    const limiter = createRateLimiter({ limit: 3, windowMs: 60_000, now: () => time });

    expect(limiter.check("1.2.3.4")).toEqual({ allowed: true, remaining: 2, retryAfterSeconds: 0 });
    expect(limiter.check("1.2.3.4")).toEqual({ allowed: true, remaining: 1, retryAfterSeconds: 0 });
    expect(limiter.check("1.2.3.4")).toEqual({ allowed: true, remaining: 0, retryAfterSeconds: 0 });
  });

  it("blocks requests over the limit with Retry-After seconds", () => {
    let time = 1_000_000;
    const limiter = createRateLimiter({ limit: 2, windowMs: 60_000, now: () => time });

    expect(limiter.check("1.2.3.4").allowed).toBe(true);
    expect(limiter.check("1.2.3.4").allowed).toBe(true);

    time += 15_500;
    const blocked = limiter.check("1.2.3.4");
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBe(45);
  });

  it("resets the window after windowMs has elapsed", () => {
    let time = 1_000_000;
    const limiter = createRateLimiter({ limit: 2, windowMs: 60_000, now: () => time });

    expect(limiter.check("1.2.3.4").allowed).toBe(true);
    expect(limiter.check("1.2.3.4").allowed).toBe(true);
    expect(limiter.check("1.2.3.4").allowed).toBe(false);

    time += 60_000;
    expect(limiter.check("1.2.3.4")).toEqual({ allowed: true, remaining: 1, retryAfterSeconds: 0 });
  });

  it("tracks keys independently", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, now: () => 1_000 });

    expect(limiter.check("ip-a").allowed).toBe(true);
    expect(limiter.check("ip-a").allowed).toBe(false);
    expect(limiter.check("ip-b").allowed).toBe(true);
  });

  it("prunes expired keys and bounds total keys to maxKeys", () => {
    let time = 1_000;
    const limiter = createRateLimiter({ limit: 5, windowMs: 60_000, maxKeys: 3, now: () => time });

    limiter.check("ip-1");
    limiter.check("ip-2");
    limiter.check("ip-3");
    expect(limiter.size()).toBe(3);

    // Expire all 3 keys, then insert a new one: expired entries are pruned first
    time += 60_000;
    limiter.check("ip-4");
    expect(limiter.size()).toBe(1);

    // Fill to cap with active keys, then add one more: oldest active key is evicted
    limiter.check("ip-5");
    limiter.check("ip-6");
    expect(limiter.size()).toBe(3);

    limiter.check("ip-7");
    expect(limiter.size()).toBe(3);
  });
});
