import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import express, { type NextFunction, type Request, type Response } from "express";
import request from "supertest";
import { createApp } from "../../../src/app.js";
import { DomainError } from "../../../src/platform/errors.js";
import { requirePermission } from "../../../src/modules/identity/index.js";
import { createActiveStudent, cleanupByEmailPrefix, uniqueEmail, cookiePair } from "../../helpers/db-fixtures.js";

const app = createApp();
const prefix = `rbac-${randomUUID()}`;

afterAll(() => cleanupByEmailPrefix(prefix));

function buildTestApp() {
  const testApp = express();
  testApp.get("/needs-meal-read", requirePermission("meal.read"), (_req: Request, res: Response) => {
    res.json({ ok: true });
  });
  testApp.get(
    "/needs-privileged-role-assign",
    requirePermission("role.assign.privileged"),
    (_req: Request, res: Response) => {
      res.json({ ok: true });
    },
  );
  testApp.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof DomainError) {
      res.status(err.status).json({ error: { code: err.code, message: err.message } });
      return;
    }
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "unexpected" } });
  });
  return testApp;
}

describe("requirePermission middleware — RBAC 401/403", () => {
  it("401 UNAUTHENTICATED with no session cookie at all", async () => {
    const res = await request(buildTestApp()).get("/needs-meal-read");

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("403 FORBIDDEN with a valid session that lacks the permission", async () => {
    const email = uniqueEmail(prefix);
    await createActiveStudent(email);
    const loginRes = await request(app).post("/auth/google").send({ credential: email });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.roles).toEqual(["STUDENT"]); // sanity: STUDENT lacks role.assign.privileged
    const cookie = cookiePair(loginRes.headers["set-cookie"]);

    const res = await request(buildTestApp()).get("/needs-privileged-role-assign").set("Cookie", cookie);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("200 when the session does hold the permission (STUDENT has meal.read)", async () => {
    const email = uniqueEmail(prefix);
    await createActiveStudent(email);
    const loginRes = await request(app).post("/auth/google").send({ credential: email });
    const cookie = cookiePair(loginRes.headers["set-cookie"]);

    const res = await request(buildTestApp()).get("/needs-meal-read").set("Cookie", cookie);

    expect(res.status).toBe(200);
  });
});
