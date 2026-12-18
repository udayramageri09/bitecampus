import type { GoogleTokenVerifier, VerifiedIdentity } from "./identity.types.js";
import { InvalidCredentialError } from "./identity.types.js";

/** Dev/test only (AUTHENTICATION_AND_AUTHORIZATION.md §7). The "credential" is just
 * the email itself, trusted outright — no signature, no Google involved. env.ts
 * refuses to boot with this active when NODE_ENV=production, so this file is never
 * reachable outside dev/test. */
export class DevStubVerifier implements GoogleTokenVerifier {
  async verify(credential: string): Promise<VerifiedIdentity> {
    const email = credential.trim().toLowerCase();
    if (!email.includes("@")) {
      throw new InvalidCredentialError("Dev stub credential must be an email address");
    }
    return { sub: `dev-stub:${email}`, email, emailVerified: true };
  }
}
