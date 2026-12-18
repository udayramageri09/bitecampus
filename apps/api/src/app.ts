import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { ZodError } from "zod";
import { env } from "./config/env.js";
import { logger } from "./platform/logger.js";
import { requestContext } from "./platform/request-context.js";
import { DomainError } from "./platform/errors.js";
import { prisma } from "./platform/db.js";
import { generalRateLimit } from "./platform/rate-limit.js";
import { identityRouter } from "./modules/identity/index.js";

export function createApp() {
  const app = express();

  // Must be set before anything reads req.ip (the rate limiter does). 0 locally; 1 in
  // front of Render's single reverse-proxy hop — see env.ts's TRUST_PROXY_HOPS comment.
  app.set("trust proxy", env.TRUST_PROXY_HOPS);

  app.use(helmet());
  // credentials: true is required for the session cookie to be usable at all from
  // the web app's own origin (AUTHENTICATION_AND_AUTHORIZATION.md §3) — without it
  // the browser blocks the client's own JS from reading a credentialed response.
  app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
  app.use(express.json());
  // requestContext must run before pinoHttp: it sets req.log and req.requestId first,
  // and pino-http only fills in req.id / req.log when they're not already set.
  app.use(requestContext);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => (req as Request).requestId,
      // Never log secrets: the raw session token rides in the Cookie/Set-Cookie
      // headers and the CSRF header is derived directly from it.
      redact: {
        paths: ['req.headers.cookie', 'req.headers["x-csrf-token"]', 'res.headers["set-cookie"]'],
        censor: "[REDACTED]",
      },
    }),
  );

  app.get("/health", (_req: Request, res: Response) => {
    res.json({ status: "ok" });
  });

  app.get("/ready", async (_req: Request, res: Response) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: "ready" });
    } catch {
      res.status(503).json({ status: "not_ready" });
    }
  });

  // After /health and /ready (they've already responded by here, so infra probes are
  // never rate-limited) and before every other route, present and future.
  app.use(generalRateLimit);

  app.use(identityRouter);

  app.use((req: Request, res: Response) => {
    res.status(404).json({
      error: { code: "NOT_FOUND", message: "Route not found", requestId: req.requestId },
    });
  });

  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof DomainError) {
      res.status(err.status).json({
        error: { code: err.code, message: err.message, requestId: req.requestId, details: err.details },
      });
      return;
    }
    if (err instanceof ZodError) {
      res.status(400).json({
        error: {
          code: "VALIDATION_FAILED",
          message: "Invalid request",
          requestId: req.requestId,
          details: err.flatten(),
        },
      });
      return;
    }
    req.log.error({ err }, "Unhandled error");
    res.status(500).json({
      error: { code: "INTERNAL_ERROR", message: "Something went wrong", requestId: req.requestId },
    });
  });

  return app;
}
