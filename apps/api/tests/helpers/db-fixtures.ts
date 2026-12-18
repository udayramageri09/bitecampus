import { randomUUID } from "node:crypto";
import { prisma } from "../../src/platform/db.js";

export function uniqueEmail(prefix: string, domain = "bmsce.ac.in"): string {
  return `${prefix}-${randomUUID()}@${domain}`;
}

/** Pulls just the `name=value` pair out of a raw Set-Cookie header, dropping
 * attributes (Path, HttpOnly, Secure, ...). Used instead of supertest's agent/cookie
 * jar, which correctly refuses to resend a Secure cookie over a plain-HTTP test
 * request — relaying the header manually lets tests exercise the full login flow
 * without ever relaxing the Secure flag in production code. */
export function cookiePair(setCookieHeader: string | string[] | undefined): string {
  const value = Array.isArray(setCookieHeader) ? setCookieHeader[0] : setCookieHeader;
  if (!value) throw new Error("No Set-Cookie header to extract from");
  return value.split(";")[0] ?? "";
}

export function createActiveStudent(email: string, displayName = "Test Student") {
  return prisma.student.create({
    data: { rosterRef: randomUUID(), email, displayName, status: "ACTIVE" },
  });
}

export function setStudentStatus(email: string, status: "ACTIVE" | "SUSPENDED" | "INACTIVE") {
  return prisma.student.update({ where: { email }, data: { status } });
}

/** Deletes everything created under a given test's email prefix, in FK order
 * (Session/UserRole are ON DELETE RESTRICT, so children must go before the User). */
export async function cleanupByEmailPrefix(prefix: string): Promise<void> {
  const users = await prisma.user.findMany({ where: { email: { startsWith: prefix } } });
  const userIds = users.map((u) => u.id);
  if (userIds.length > 0) {
    await prisma.session.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.userRole.deleteMany({ where: { userId: { in: userIds } } });
  }
  await prisma.student.deleteMany({ where: { email: { startsWith: prefix } } });
  if (userIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }
}
