import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../../../src/app.js";

// Deliberately its own file: express-rate-limit's state is a module-level singleton
// (apps/api/src/modules/identity/rate-limit.ts) shared by every request in this
// process, and Vitest isolates test files into separate workers by default — so
// this file gets a fresh limiter with no interference from auth.test.ts/rbac.test.ts,
// and vice versa (their call counts don't creep toward this file's threshold either).
const app = createApp();

describe("rate limiting on /auth/google (API_CONTRACTS.md §10: 10/min per IP)", () => {
  it("the 11th request within the window is rejected with 429 RATE_LIMITED", async () => {
    let lastStatus = 0;
    let lastBody: unknown;
    for (let i = 0; i < 11; i += 1) {
      const res = await request(app).post("/auth/google").send({ credential: "not-an-email" });
      lastStatus = res.status;
      lastBody = res.body;
    }
    expect(lastStatus).toBe(429);
    expect((lastBody as { error?: { code?: string } }).error?.code).toBe("RATE_LIMITED");
  });
});
