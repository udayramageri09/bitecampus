import type { Prisma } from "@prisma/client";
import { prisma } from "../../platform/db.js";

// Every function below takes an optional `db` so a caller can run the whole
// sequence inside prisma.$transaction(...) — see service.ts's loginWithGoogle,
// demoLogin and logout, which all use this to make session-create + audit-record
// (and, for sign-in, user-upsert + role-grant) commit or fail together.
type Db = Prisma.TransactionClient | typeof prisma;

export function findStudentByEmail(email: string, db: Db = prisma) {
  return db.student.findUnique({ where: { email } });
}

export function findUserByEmail(email: string, db: Db = prisma) {
  return db.user.findUnique({ where: { email } });
}

export function findUserById(userId: string) {
  return prisma.user.findUniqueOrThrow({ where: { id: userId } });
}

export async function upsertUserBySignIn(
  params: { email: string; googleSub: string; displayName: string },
  db: Db = prisma,
) {
  return db.user.upsert({
    where: { email: params.email },
    create: { email: params.email, googleSub: params.googleSub, displayName: params.displayName },
    update: { googleSub: params.googleSub },
  });
}

export function linkStudentToUser(studentId: string, userId: string, db: Db = prisma) {
  return db.student.update({ where: { id: studentId }, data: { userId } });
}

export async function ensureUserRole(userId: string, roleKey: string, db: Db = prisma, grantedBy: string | null = null) {
  const role = await db.role.findUniqueOrThrow({ where: { key: roleKey } });
  await db.userRole.upsert({
    where: { userId_roleId: { userId, roleId: role.id } },
    create: { userId, roleId: role.id, grantedBy },
    update: {},
  });
}

export async function getRolesAndPermissions(userId: string): Promise<{ roles: string[]; permissions: string[] }> {
  const userRoles = await prisma.userRole.findMany({
    where: { userId },
    include: { role: { include: { rolePermissions: { include: { permission: true } } } } },
  });
  const roles = new Set<string>();
  const permissions = new Set<string>();
  for (const userRole of userRoles) {
    roles.add(userRole.role.key);
    for (const rolePermission of userRole.role.rolePermissions) {
      permissions.add(rolePermission.permission.key);
    }
  }
  return { roles: [...roles], permissions: [...permissions] };
}

export function createSession(params: { tokenHash: string; userId: string; expiresAt: Date }, db: Db = prisma) {
  return db.session.create({
    data: { id: params.tokenHash, userId: params.userId, expiresAt: params.expiresAt },
  });
}

export function findActiveSessionByHash(tokenHash: string) {
  return prisma.session.findFirst({
    where: { id: tokenHash, revokedAt: null, expiresAt: { gt: new Date() } },
  });
}

export function touchSession(tokenHash: string) {
  return prisma.session.update({ where: { id: tokenHash }, data: { lastSeenAt: new Date() } });
}

export function revokeSession(tokenHash: string, db: Db = prisma) {
  return db.session.updateMany({
    where: { id: tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export function findStudentByUserId(userId: string) {
  return prisma.student.findUnique({ where: { userId } });
}
