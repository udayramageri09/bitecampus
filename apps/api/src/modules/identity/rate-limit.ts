import { rateLimit } from "express-rate-limit";
import type { Request, Response } from "express";

// API_CONTRACTS.md §10: "/auth/google: 10/min per IP" (PROPOSED, configurable).
const AUTH_RATE_LIMIT_WINDOW_MS = 60_000;
const AUTH_RATE_LIMIT_MAX_REQUESTS = 10;

// /auth/demo-login gets the same tight limit — it needs no credential at all, so it's
// at least as attractive a flood/abuse target.
export const authRateLimit = rateLimit({
  windowMs: AUTH_RATE_LIMIT_WINDOW_MS,
  limit: AUTH_RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    res.status(429).json({
      error: { code: "RATE_LIMITED", message: "Too many requests, try again later", requestId: req.requestId },
    });
  },
});
