import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../../../src/app.js";

describe("GET /health", () => {
  it("returns 200 and a bare status, liveness only", async () => {
    const app = createApp();
    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});

describe("GET /ready", () => {
  it("returns 200 with no internal details when the real test database is reachable (API_CONTRACTS.md §9)", async () => {
    const app = createApp();
    const res = await request(app).get("/ready");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ready" });
  });
});

describe("unknown route", () => {
  it("returns the error envelope with a requestId", async () => {
    const app = createApp();
    const res = await request(app).get("/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
    expect(typeof res.body.error.requestId).toBe("string");
  });
});
