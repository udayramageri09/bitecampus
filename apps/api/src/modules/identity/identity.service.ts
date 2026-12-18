import { DomainError } from "../../platform/errors.js";
import { allowedEmailDomains, env } from "../../config/env.js";
import { prisma } from "../../platform/db.js";
import { googleVerifier } from "./verifier.js";
import { InvalidCredentialError } from "./identity.types.js";
import * as repo from "./identity.repository.js";
import * as audit from "../audit/index.js";
import { DEMO_ACCOUNT_EMAIL_BY_ROLE } from "./demo-accounts.js";
import {
  generateSessionToken,
  hashSessionToken,
  SESSION_ABSOLUTE_TTL_MS,
  SESSION_IDLE_TTL_MS,
} from "./session.js";

export interface LoginResult {
  sessionToken: string;
  user: { id: string; email: string; displayName: string };
  roles: string[];
  permissions: string[];
  student: { id: string; status: string } | null;
}

/** The one login path for both real Google and the dev stub — everything after
 * `googleVerifier.verify` is identical regardless of which one ran
 * (AUTHENTICATION_AND_AUTHORIZATION.md §2). */
export async function loginWithGoogle(credential: string, requestId: string | undefined): Promise<LoginResult> {
  let identity;
  try {
    identity = await googleVerifier.verify(credential);
  } catch (err) {
    if (err instanceof InvalidCredentialError) {
      throw new DomainError("AUTH_INVALID_TOKEN", err.message, 401);
    }
    throw err;
  }

  if (!identity.emailVerified) {
    throw new DomainError("AUTH_INVALID_TOKEN", "Email is not verified", 401);
  }

  const email = identity.email.trim().toLowerCase();
  const domain = email.split("@")[1] ?? "";
  if (allowedEmailDomains.length === 0 || !allowedEmailDomains.includes(domain)) {
    throw new DomainError(
      "AUTH_DOMAIN_NOT_ALLOWED",
      "Outside-college access is planned for a future version.",
      403,
    );
  }

  // Student lookup only decides WHICH branch runs below; it's re-read inside the
  // transaction isn't needed since nothing else can change a Student's status
  // concurrently in a way that matters here, and the writes themselves are what need
  // to be atomic with each other (and with the audit record), not this initial read.
  const student = await repo.findStudentByEmail(email);
  if (student && student.status !== "ACTIVE") {
    // DR-E2: a Student record that exists but isn't ACTIVE must be rejected even if
    // it was linked to a User during an earlier, active sign-in — status is re-checked
    // on every sign-in, not just the first one.
    throw new DomainError("STUDENT_NOT_ACTIVE", "This student account is not active", 403);
  }
  if (!student) {
    const existingUser = await repo.findUserByEmail(email);
    if (!existingUser) {
      throw new DomainError("AUTH_NOT_ON_ROSTER", "No active student record for this email", 403);
    }
  }

  const sessionToken = generateSessionToken();
  const userId = await prisma.$transaction(async (tx) => {
    let resolvedUserId: string;
    if (student) {
      const user = await repo.upsertUserBySignIn(
        { email, googleSub: identity.sub, displayName: student.displayName },
        tx,
      );
      resolvedUserId = user.id;
      if (student.userId !== user.id) {
        await repo.linkStudentToUser(student.id, user.id, tx);
      }
      await repo.ensureUserRole(user.id, "STUDENT", tx);
    } else {
      // Re-fetched inside the transaction (via tx, not the bare client) rather than
      // trusting the pre-check above, since this IS the write path and must see a
      // consistent snapshot.
      const existingUser = await repo.findUserByEmail(email, tx);
      if (!existingUser) {
        throw new DomainError("AUTH_NOT_ON_ROSTER", "No active student record for this email", 403);
      }
      resolvedUserId = existingUser.id;
    }

    await repo.createSession(
      {
        tokenHash: hashSessionToken(sessionToken),
        userId: resolvedUserId,
        expiresAt: new Date(Date.now() + SESSION_ABSOLUTE_TTL_MS),
      },
      tx,
    );
    await audit.record(
      { actorType: "USER", actorId: resolvedUserId, action: "auth.sign_in", entityType: "User", entityId: resolvedUserId, requestId },
      tx,
    );
    return resolvedUserId;
  });

  return buildLoginResult(sessionToken, userId);
}

/** Public-demo-only shortcut (D-052): signs in as a pre-seeded synthetic account by
 * role, no credential needed. The route must gate this on env.DEMO_MODE itself; this
 * check is defense in depth, not the only guard. */
export async function demoLogin(roleKey: string, requestId: string | undefined): Promise<LoginResult> {
  if (!env.DEMO_MODE) {
    throw new DomainError("DEMO_MODE_DISABLED", "Demo login is not enabled", 403);
  }
  const email = DEMO_ACCOUNT_EMAIL_BY_ROLE[roleKey];
  if (!email) {
    throw new DomainError("VALIDATION_FAILED", `Unknown demo role: ${roleKey}`, 400);
  }
  const user = await repo.findUserByEmail(email);
  if (!user) {
    throw new DomainError("DEMO_ACCOUNT_MISSING", `Demo account for ${roleKey} was not seeded`, 500);
  }

  const sessionToken = generateSessionToken();
  await prisma.$transaction(async (tx) => {
    await repo.createSession(
      {
        tokenHash: hashSessionToken(sessionToken),
        userId: user.id,
        expiresAt: new Date(Date.now() + SESSION_ABSOLUTE_TTL_MS),
      },
      tx,
    );
    await audit.record(
      { actorType: "USER", actorId: user.id, action: "auth.demo_login", entityType: "User", entityId: user.id, data: { roleKey }, requestId },
      tx,
    );
  });

  return buildLoginResult(sessionToken, user.id);
}

export async function logout(sessionToken: string, requestId: string | undefined): Promise<void> {
  const tokenHash = hashSessionToken(sessionToken);
  await prisma.$transaction(async (tx) => {
    const result = await repo.revokeSession(tokenHash, tx);
    if (result.count > 0) {
      await audit.record(
        { actorType: "SYSTEM", action: "auth.logout", entityType: "Session", entityId: tokenHash, requestId },
        tx,
      );
    }
  });
}

export interface Principal {
  userId: string;
  sessionToken: string;
  roles: string[];
  permissions: string[];
}

/** Loads roles/permissions fresh on every call — never cached across requests
 * (USER_ROLES_AND_PERMISSIONS.md §5). Returns null for any invalid session: revoked,
 * past absolute expiry, or idle past the 24h window. */
export async function getPrincipalFromToken(sessionToken: string): Promise<Principal | null> {
  const tokenHash = hashSessionToken(sessionToken);
  const session = await repo.findActiveSessionByHash(tokenHash);
  if (!session) return null;

  const idleFor = Date.now() - session.lastSeenAt.getTime();
  if (idleFor > SESSION_IDLE_TTL_MS) return null;

  await repo.touchSession(tokenHash);
  const { roles, permissions } = await repo.getRolesAndPermissions(session.userId);
  return { userId: session.userId, sessionToken, roles, permissions };
}

export interface UserSnapshot {
  user: { id: string; email: string; displayName: string };
  roles: string[];
  permissions: string[];
  student: { id: string; status: string } | null;
}

/** Shared by the login response and GET /me — same shape, same fresh-every-time
 * roles/permissions lookup. */
export async function getUserSnapshot(userId: string): Promise<UserSnapshot> {
  const [user, { roles, permissions }, student] = await Promise.all([
    repo.findUserById(userId),
    repo.getRolesAndPermissions(userId),
    repo.findStudentByUserId(userId),
  ]);
  return {
    user: { id: user.id, email: user.email, displayName: user.displayName },
    roles,
    permissions,
    student: student ? { id: student.id, status: student.status } : null,
  };
}

async function buildLoginResult(sessionToken: string, userId: string): Promise<LoginResult> {
  const snapshot = await getUserSnapshot(userId);
  return { sessionToken, ...snapshot };
}
