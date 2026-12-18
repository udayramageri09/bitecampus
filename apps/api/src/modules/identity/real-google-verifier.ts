import { OAuth2Client } from "google-auth-library";
import type { GoogleTokenVerifier, VerifiedIdentity } from "./identity.types.js";
import { InvalidCredentialError } from "./identity.types.js";

/** Verifies signature, issuer, audience and expiry against Google's own certs
 * (AUTHENTICATION_AND_AUTHORIZATION.md §2). Only used when AUTH_DEV_STUB=false.
 * Takes clientId as a constructor param (not read from env internally) so it's
 * testable with a fake client ID and a mocked OAuth2Client. */
export class RealGoogleVerifier implements GoogleTokenVerifier {
  private readonly client: OAuth2Client;

  constructor(private readonly clientId: string | undefined) {
    this.client = new OAuth2Client(clientId);
  }

  async verify(credential: string): Promise<VerifiedIdentity> {
    if (!this.clientId) {
      throw new InvalidCredentialError("GOOGLE_CLIENT_ID is not configured");
    }
    try {
      const ticket = await this.client.verifyIdToken({
        idToken: credential,
        audience: this.clientId,
      });
      const payload = ticket.getPayload();
      if (!payload?.sub || !payload.email) {
        throw new InvalidCredentialError("Token payload missing sub/email");
      }
      return {
        sub: payload.sub,
        email: payload.email,
        emailVerified: payload.email_verified === true,
      };
    } catch (err) {
      if (err instanceof InvalidCredentialError) throw err;
      throw new InvalidCredentialError((err as Error).message);
    }
  }
}
