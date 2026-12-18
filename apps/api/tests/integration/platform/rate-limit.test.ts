import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../../../src/app.js";
import { env } from "../../../src/config/env.js";

// Its own file for the same reason as the auth-specific rate-limit test: the limiter
// is a module-level singleton shared by every request in this process, and Vitest
// isolates test files into separate workers by default.
const app = createApp();

describe("general rate limit on every route (CodeQL: missing rate limiting on authorized routes)", () => {
  it("GET /me returns 429 RATE_LIMITED, standard envelope, once the general limit is exceeded", async () => {
    let lastStatus = 0;
    let lastBody: unknown;
    // The rate limiter runs before requireSession, so an unauthenticated GET /me still
    // counts toward the limit — no need to create a real session for this test.
    for (let i = 0; i < env.RATE_LIMIT_MAX + 1; i += 1) {
      const res = await request(app).get("/me");
      lastStatus = res.status;
      lastBody = res.body;
    }
    expect(lastStatus).toBe(429);
    expect((lastBody as { error?: { code?: string } }).error?.code).toBe("RATE_LIMITED");
  });
});
