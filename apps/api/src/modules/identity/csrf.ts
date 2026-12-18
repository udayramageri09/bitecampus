import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../../config/env.js";

/** Double-submit CSRF: the token is just an HMAC of the (HttpOnly, unreadable-by-JS)
 * session token, so GET /auth/csrf can hand it to the page's JS without any extra
 * storage, and the middleware can recompute it from the cookie to check a match. */
export function computeCsrfToken(sessionToken: string): string {
  return createHmac("sha256", env.SESSION_SECRET).update(sessionToken).digest("base64url");
}

export function verifyCsrfToken(sessionToken: string, candidate: string): boolean {
  const expected = Buffer.from(computeCsrfToken(sessionToken));
  const actual = Buffer.from(candidate);
  // timingSafeEqual throws on a length mismatch rather than returning false — check first.
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}
