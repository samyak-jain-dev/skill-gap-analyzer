import { afterEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";
import { checkRateLimit, rateLimitErrorResponse } from "@/lib/rate-limit";

function fakeRequest(ip = "203.0.113.10"): NextRequest {
  return {
    headers: new Headers({ "x-forwarded-for": ip }),
  } as unknown as NextRequest;
}

describe("rate-limit", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("enforces per-window request quotas and resets once the window expires", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T00:00:00Z"));

    const req = fakeRequest("198.51.100.5");
    const opts = { limit: 2, windowMs: 10_000, namespace: "test-quota" };

    const first = checkRateLimit(req, opts, "user-1");
    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(1);

    const second = checkRateLimit(req, opts, "user-1");
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);

    const blocked = checkRateLimit(req, opts, "user-1");
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);

    // Different user key is unaffected
    const otherUser = checkRateLimit(req, opts, "user-2");
    expect(otherUser.allowed).toBe(true);

    // Advancing past window resets quota
    vi.advanceTimersByTime(10_001);
    const afterReset = checkRateLimit(req, opts, "user-1");
    expect(afterReset.allowed).toBe(true);
    expect(afterReset.remaining).toBe(1);
  });

  it("builds a 429 JSON response with Retry-After header", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T00:00:00Z"));

    const res = rateLimitErrorResponse(Date.now() + 5_000);
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("5");
    const body = await res.json();
    expect(body.retryAfterSeconds).toBe(5);
  });
});
