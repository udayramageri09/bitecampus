import { useState } from "react";
import { useNavigate } from "react-router";
import { motion } from "motion/react";
import { AlertCircle } from "lucide-react";
import { demoLogin, signInWithCredential, type LoginResponse } from "../../lib/api";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";

const DEMO_ROLES = [
  { role: "STUDENT", label: "Demo Student" },
  { role: "MAIN_ADMIN", label: "Demo Main Admin" },
  { role: "MEAL_ADMIN", label: "Demo Meal Admin" },
  { role: "INVENTORY_ADMIN", label: "Demo Inventory Admin" },
  { role: "COUNTER_STAFF", label: "Demo Counter Staff" },
];

function destinationFor(result: LoginResponse): string {
  return result.roles.includes("STUDENT") ? "/app/today" : "/console/dashboard";
}

export function SignInPage() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState<string | null>(null); // which action is in flight
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  async function handleResult(action: string, run: () => Promise<LoginResponse>) {
    setPending(action);
    setError(null);
    try {
      const result = await run();
      navigate(destinationFor(result), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="w-full max-w-sm"
      >
        <Card className="p-6">
          <h1 className="text-2xl font-semibold">
            Bite<span className="text-brand">Campus</span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Your campus. Your food. Your way.</p>

          <Button variant="secondary" className="mt-6 w-full" disabled title="Needs a real Google OAuth client ID">
            Sign in with Google (coming soon)
          </Button>

          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void handleResult("dev-stub", () => signInWithCredential(email));
            }}
          >
            <input
              type="email"
              required
              placeholder="you@bmsce.ac.in (dev sign-in)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 flex-1 rounded-input border border-border bg-background px-3 text-sm"
            />
            <Button type="submit" disabled={pending === "dev-stub"}>
              {pending === "dev-stub" ? "…" : "Go"}
            </Button>
          </form>

          <div className="mt-6 border-t border-border pt-4">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Public demo — synthetic accounts
            </p>
            <div className="grid grid-cols-1 gap-2">
              {DEMO_ROLES.map(({ role, label }) => (
                <Button
                  key={role}
                  variant="secondary"
                  size="sm"
                  disabled={pending === role}
                  onClick={() => void handleResult(role, () => demoLogin(role))}
                >
                  {pending === role ? "…" : label}
                </Button>
              ))}
            </div>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-input border border-danger/30 bg-danger/5 p-3 text-sm text-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
        </Card>
      </motion.div>
    </div>
  );
}
