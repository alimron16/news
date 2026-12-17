import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkRateLimit } from "@/lib/security/rate-limit";

describe("Sliding Window Rate Limiter", () => {
  it("allows up to limit requests and blocks the next one with Retry-After", async () => {
    const key = `test-ip-${Date.now()}-${Math.random()}`;

    for (let i = 1; i <= 5; i++) {
      const res = await checkRateLimit({ key, limit: 5, windowMs: 60_000 });
      assert.equal(res.allowed, true);
      assert.equal(res.remaining, 5 - i);
    }

    const blocked = await checkRateLimit({ key, limit: 5, windowMs: 60_000 });
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.remaining, 0);
    assert.ok(blocked.retryAfterSeconds > 0);
  });
});
