/** What we trust about the caller once a credential has been verified. Never trust
 * anything else the client sends (email, role, student id) as authority (D-005 §2). */
export interface VerifiedIdentity {
  sub: string;
  email: string;
  emailVerified: boolean;
}

/** Real Google and the dev stub are interchangeable behind this boundary — the rest
 * of the login flow (domain check, roster check, session creation) never knows which
 * one ran. Same shape as injecting Clock/PaymentProvider elsewhere in the codebase. */
export interface GoogleTokenVerifier {
  verify(credential: string): Promise<VerifiedIdentity>;
}

export class InvalidCredentialError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidCredentialError";
  }
}
