import { rateLimit } from "express-rate-limit";
import type { Request, Response } from "express";
import { env } from "../config/env.js";

/** Applies to every mounted route except /health and /ready (app.ts mounts this
 * after those two, so they've already responded by the time a request would reach
 * it). Generous by design — this exists so NO route is ever unrate-limited by
 * omission, not to be the primary defense for any one endpoint.
 *
 * A route with its own tighter requirements (today: authRateLimit on the login
 * routes; later: terminal QR refresh every ~15s, redemption at meal-rush volume)
 * adds its OWN express-rate-limit instance as additional route-specific middleware.
 * Each limiter tracks its own counter, so a stricter route-specific limit and this
 * general one never conflict — whichever is hit first responds 429. See
 * ARCHITECTURE.md §7 for where that pattern is expected to be used. */
export const generalRateLimit = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  limit: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    res.status(429).json({
      error: { code: "RATE_LIMITED", message: "Too many requests, try again later", requestId: req.requestId },
    });
  },
});
