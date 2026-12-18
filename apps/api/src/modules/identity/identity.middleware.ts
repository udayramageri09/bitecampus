import type { NextFunction, Request, Response } from "express";
import { DomainError } from "../../platform/errors.js";
import { readSessionToken } from "./session.js";
import { verifyCsrfToken } from "./csrf.js";
import { getPrincipalFromToken, type Principal } from "./identity.service.js";

declare module "express-serve-static-core" {
  interface Request {
    principal?: Principal;
  }
}

async function resolvePrincipalOrThrow(req: Request): Promise<Principal> {
  const token = readSessionToken(req);
  if (!token) {
    throw new DomainError("UNAUTHENTICATED", "Sign in required", 401);
  }
  const principal = await getPrincipalFromToken(token);
  if (!principal) {
    throw new DomainError("UNAUTHENTICATED", "Session is invalid or expired", 401);
  }
  return principal;
}

/** Requires a valid session only, no specific permission (GET /me, GET /auth/csrf). */
export async function requireSession(req: Request, _res: Response, next: NextFunction) {
  try {
    req.principal = await resolvePrincipalOrThrow(req);
    next();
  } catch (err) {
    next(err);
  }
}

/** Route-level permission check (USER_ROLES_AND_PERMISSIONS.md §5): 401 with no
 * valid session, 403 with a session that lacks the permission. Object-level ("own")
 * checks happen in the service, not here. */
export function requirePermission(permissionKey: string) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const principal = await resolvePrincipalOrThrow(req);
      if (!principal.permissions.includes(permissionKey)) {
        throw new DomainError("FORBIDDEN", `Missing permission: ${permissionKey}`, 403);
      }
      req.principal = principal;
      next();
    } catch (err) {
      next(err);
    }
  };
}

/** Sign-in has no session yet, so requireCsrf can't apply — this is the designed
 * substitute for the login routes specifically: a cross-site HTML form can never set
 * `Content-Type: application/json` (only simple form-encoded/multipart/text values
 * are allowed cross-origin without a CORS preflight), so this closes the login-CSRF
 * path explicitly instead of relying on it as a side effect of which body parsers
 * happen to be mounted. */
export function requireJsonContentType(req: Request, _res: Response, next: NextFunction) {
  if (!req.is("application/json")) {
    next(new DomainError("VALIDATION_FAILED", "Content-Type must be application/json", 400));
    return;
  }
  next();
}

/** Every POST/PUT/PATCH/DELETE from an authenticated session needs this
 * (AUTHENTICATION_AND_AUTHORIZATION.md §3). Sign-in itself is exempt — there's no
 * session yet to derive the token from. Must run after the cookie is readable; does
 * not itself establish req.principal, so pair it with requireSession/requirePermission. */
export function requireCsrf(req: Request, _res: Response, next: NextFunction) {
  const token = readSessionToken(req);
  const header = req.headers["x-csrf-token"];
  if (!token || typeof header !== "string" || !verifyCsrfToken(token, header)) {
    next(new DomainError("FORBIDDEN", "Missing or invalid CSRF token", 403));
    return;
  }
  next();
}
