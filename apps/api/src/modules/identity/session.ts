import { randomBytes, createHash } from "node:crypto";
import { parseCookie, stringifySetCookie } from "cookie";
import type { Request } from "express";

export const SESSION_COOKIE_NAME = "bc_session";
// Always Secure (AUTHENTICATION_AND_AUTHORIZATION.md §2) — never derived from
// NODE_ENV. A test-environment process is not the same thing as a non-HTTPS
// connection, and gating this on an env var created a real path for the flag to
// silently disappear in any shared/network-reachable process started with
// NODE_ENV=test. Tests that need the full cookie round trip relay the Set-Cookie
// header manually instead of relying on a client cookie jar to honor Secure.
// Working defaults (AUTHENTICATION_AND_AUTHORIZATION.md §3): 7-day absolute, 24h idle.
export const SESSION_ABSOLUTE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const SESSION_IDLE_TTL_MS = 24 * 60 * 60 * 1000;

/** Random 256-bit token. Only its hash (below) is ever stored (P-004) — this raw
 * value lives solely in the HttpOnly cookie. */
export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function serializeSessionCookie(token: string): string {
  return stringifySetCookie({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_ABSOLUTE_TTL_MS / 1000,
  });
}

export function serializeLogoutCookie(): string {
  return stringifySetCookie({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function readSessionToken(req: Request): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  return parseCookie(header)[SESSION_COOKIE_NAME];
}
