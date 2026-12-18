import type { Request, Response, NextFunction } from "express";
import { googleSignInSchema, demoLoginSchema } from "./identity.schemas.js";
import * as service from "./identity.service.js";
import { serializeSessionCookie, serializeLogoutCookie, readSessionToken } from "./session.js";
import { computeCsrfToken } from "./csrf.js";

/** Parse/validate request → call service → shape response. No Prisma, no business
 * rules here — those live in identity.service.ts. */

function sendLoginResult(res: Response, result: service.LoginResult): void {
  res.setHeader("Set-Cookie", serializeSessionCookie(result.sessionToken));
  res.json({ user: result.user, roles: result.roles, permissions: result.permissions, student: result.student });
}

export async function loginWithGoogle(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = googleSignInSchema.parse(req.body);
    const result = await service.loginWithGoogle(body.credential, req.requestId);
    sendLoginResult(res, result);
  } catch (err) {
    next(err);
  }
}

export async function demoLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = demoLoginSchema.parse(req.body);
    const result = await service.demoLogin(body.role, req.requestId);
    sendLoginResult(res, result);
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = readSessionToken(req);
    if (token) {
      await service.logout(token, req.requestId);
    }
    res.setHeader("Set-Cookie", serializeLogoutCookie());
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const snapshot = await service.getUserSnapshot(req.principal!.userId);
    res.json(snapshot);
  } catch (err) {
    next(err);
  }
}

export function getCsrfToken(req: Request, res: Response): void {
  res.json({ csrfToken: computeCsrfToken(req.principal!.sessionToken) });
}
