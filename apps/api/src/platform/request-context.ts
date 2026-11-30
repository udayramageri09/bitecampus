import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { logger } from "./logger.js";

declare module "express-serve-static-core" {
  interface Request {
    requestId: string;
    log: typeof logger;
  }
}

export function requestContext(req: Request, res: Response, next: NextFunction): void {
  const requestId = `req_${randomUUID()}`;
  req.requestId = requestId;
  req.log = logger.child({ requestId });
  res.setHeader("X-Request-Id", requestId);
  next();
}
