import { env } from "../../config/env.js";
import { DevStubVerifier } from "./dev-stub-verifier.js";
import { RealGoogleVerifier } from "./real-google-verifier.js";
import type { GoogleTokenVerifier } from "./identity.types.js";

export const googleVerifier: GoogleTokenVerifier = env.AUTH_DEV_STUB
  ? new DevStubVerifier()
  : new RealGoogleVerifier(env.GOOGLE_CLIENT_ID);
