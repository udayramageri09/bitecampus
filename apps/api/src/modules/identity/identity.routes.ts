import { Router } from "express";
import { env } from "../../config/env.js";
import * as controller from "./identity.controller.js";
import { requireSession, requireCsrf, requireJsonContentType } from "./identity.middleware.js";
import { authRateLimit } from "./rate-limit.js";

/** HTTP wiring only — paths, middleware order, which controller function handles
 * each route. No parsing, no business logic: that's identity.controller.ts. */
export const identityRouter = Router();

identityRouter.post("/auth/google", authRateLimit, requireJsonContentType, controller.loginWithGoogle);

// Only registered at all when DEMO_MODE=true — otherwise it falls through to the
// ordinary 404 handler, same as any other unknown route.
if (env.DEMO_MODE) {
  identityRouter.post("/auth/demo-login", authRateLimit, requireJsonContentType, controller.demoLogin);
}

identityRouter.post("/auth/logout", requireSession, requireCsrf, controller.logout);
identityRouter.get("/me", requireSession, controller.getMe);
identityRouter.get("/auth/csrf", requireSession, controller.getCsrfToken);
