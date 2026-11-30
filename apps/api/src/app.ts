import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.js";
import { logger } from "./platform/logger.js";
import { requestContext } from "./platform/request-context.js";
import { DomainError } from "./platform/errors.js";
import { prisma } from "./platform/db.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.WEB_ORIGIN }));
  app.use(express.json());
  // requestContext must run before pinoHttp: it sets req.log and req.requestId first,
  // and pino-http only fills in req.id / req.log when they're not already set.
  app.use(requestContext);
  app.use(pinoHttp({ logger, genReqId: (req) => (req as Request).requestId }));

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
    req.log.error({ err }, "Unhandled error");
    res.status(500).json({
      error: { code: "INTERNAL_ERROR", message: "Something went wrong", requestId: req.requestId },
    });
  });

  return app;
}
