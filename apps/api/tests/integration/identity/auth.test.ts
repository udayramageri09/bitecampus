import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../../../src/app.js";
import {
  createActiveStudent,
  setStudentStatus,
  cleanupByEmailPrefix,
  uniqueEmail,
  cookiePair,
} from "../../helpers/db-fixtures.js";

const app = createApp();
const prefix = `ac-auth-${randomUUID()}`;

afterAll(() => cleanupByEmailPrefix(prefix));

describe("POST /auth/google (dev stub) — AC-AUTH", () => {
  it("AC-AUTH-01 (route level): the stub's own invalid-credential rejection reaches the client as 401 AUTH_INVALID_TOKEN, no user created", async () => {
    const credentialWithNoAtSign = `not-an-email-${randomUUID()}`;
    const res = await request(app).post("/auth/google").send({ credential: credentialWithNoAtSign });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("AUTH_INVALID_TOKEN");
    expect(res.headers["set-cookie"]).toBeUndefined();
  });

  it("rejects a non-JSON content type before touching the verifier at all (login-CSRF mitigation)", async () => {
    const res = await request(app)
      .post("/auth/google")
      .set("Content-Type", "text/plain")
      .send(JSON.stringify({ credential: uniqueEmail(prefix) }));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_FAILED");
  });

  it("regression: a Student suspended after an earlier active sign-in is rejected, not silently let through the staff path", async () => {
    const email = uniqueEmail(prefix);
    await createActiveStudent(email, "Will Be Suspended");

    const firstLogin = await request(app).post("/auth/google").send({ credential: email });
    expect(firstLogin.status).toBe(200); // links User while still ACTIVE

    await setStudentStatus(email, "SUSPENDED");

    const secondLogin = await request(app).post("/auth/google").send({ credential: email });
    expect(secondLogin.status).toBe(403);
    expect(secondLogin.body.error.code).toBe("STUDENT_NOT_ACTIVE");
  });

  it("AC-AUTH-02: a verified email on a disallowed domain → 403 AUTH_DOMAIN_NOT_ALLOWED", async () => {
    const res = await request(app).post("/auth/google").send({ credential: `${prefix}@other.com` });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTH_DOMAIN_NOT_ALLOWED");
  });

  it("AC-AUTH-03: allowed domain, no ACTIVE Student → 403 AUTH_NOT_ON_ROSTER", async () => {
    const email = uniqueEmail(prefix);
    const res = await request(app).post("/auth/google").send({ credential: email });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTH_NOT_ON_ROSTER");
  });

  it("AC-AUTH-04: first sign-in of an eligible student links the User and grants only STUDENT", async () => {
    const email = uniqueEmail(prefix);
    await createActiveStudent(email, "AC Auth Test Student");

    const res = await request(app).post("/auth/google").send({ credential: email });

    expect(res.status).toBe(200);
    expect(res.body.roles).toEqual(["STUDENT"]);
    expect(res.body.student).not.toBeNull();
    expect(res.body.student.status).toBe("ACTIVE");
    expect(res.headers["set-cookie"]?.[0]).toMatch(/^bc_session=/);
  });

  it("AC-AUTH-05: after logout, the old session cookie returns 401", async () => {
    const email = uniqueEmail(prefix);
    await createActiveStudent(email);

    const loginRes = await request(app).post("/auth/google").send({ credential: email });
    expect(loginRes.status).toBe(200);
    const cookie = cookiePair(loginRes.headers["set-cookie"]);

    const csrfRes = await request(app).get("/auth/csrf").set("Cookie", cookie);
    expect(csrfRes.status).toBe(200);

    const logoutRes = await request(app)
      .post("/auth/logout")
      .set("Cookie", cookie)
      .set("X-CSRF-Token", csrfRes.body.csrfToken);
    expect(logoutRes.status).toBe(204);

    const meRes = await request(app).get("/me").set("Cookie", cookie);
    expect(meRes.status).toBe(401);
    expect(meRes.body.error.code).toBe("UNAUTHENTICATED");
  });
});
