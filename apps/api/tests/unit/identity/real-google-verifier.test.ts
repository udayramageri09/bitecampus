import { describe, it, expect, vi, beforeEach } from "vitest";

const { verifyIdToken } = vi.hoisted(() => ({ verifyIdToken: vi.fn() }));

vi.mock("google-auth-library", () => ({
  // Must be a real class/function, not an arrow function — `new OAuth2Client(...)`
  // requires something construct-able.
  OAuth2Client: class {
    verifyIdToken = verifyIdToken;
  },
}));

const { RealGoogleVerifier } = await import("../../../src/modules/identity/real-google-verifier.js");
const { InvalidCredentialError } = await import("../../../src/modules/identity/identity.types.js");

describe("RealGoogleVerifier — AC-AUTH-01 (invalid token → rejected, no user created)", () => {
  beforeEach(() => {
    verifyIdToken.mockReset();
  });

  it("rejects when the library itself rejects (bad signature/aud/exp)", async () => {
    verifyIdToken.mockRejectedValue(new Error("Wrong number of segments in token: foo"));
    const verifier = new RealGoogleVerifier("test-client-id");
    await expect(verifier.verify("bad-token")).rejects.toBeInstanceOf(InvalidCredentialError);
  });

  it("rejects when the payload is missing sub or email", async () => {
    verifyIdToken.mockResolvedValue({ getPayload: () => ({ email_verified: true }) });
    const verifier = new RealGoogleVerifier("test-client-id");
    await expect(verifier.verify("token")).rejects.toBeInstanceOf(InvalidCredentialError);
  });

  it("surfaces email_verified=false on the identity — the login service rejects this, not the verifier", async () => {
    verifyIdToken.mockResolvedValue({
      getPayload: () => ({ sub: "123", email: "x@bmsce.ac.in", email_verified: false }),
    });
    const verifier = new RealGoogleVerifier("test-client-id");
    const identity = await verifier.verify("token");
    expect(identity.emailVerified).toBe(false);
  });

  it("rejects outright when no GOOGLE_CLIENT_ID was configured", async () => {
    const verifier = new RealGoogleVerifier(undefined);
    await expect(verifier.verify("token")).rejects.toBeInstanceOf(InvalidCredentialError);
    expect(verifyIdToken).not.toHaveBeenCalled();
  });
});
