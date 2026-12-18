import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { AlertCircle } from "lucide-react";
import { getMe, signOut, type MeResponse } from "../../lib/api";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Skeleton } from "../../components/ui/skeleton";

type State = { status: "loading" } | { status: "error"; message: string } | { status: "success"; me: MeResponse };

export function ProfilePage() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [signingOut, setSigningOut] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    getMe()
      .then((me) => {
        if (!cancelled) setState({ status: "success", me });
      })
      .catch((err: unknown) => {
        if (!cancelled) setState({ status: "error", message: err instanceof Error ? err.message : "Failed to load" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      navigate("/sign-in", { replace: true });
    } finally {
      setSigningOut(false);
    }
  }

  if (state.status === "loading") {
    return (
      <div className="space-y-3">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-10 w-2/3" />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <AlertCircle className="h-10 w-10 text-danger" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">{state.message}</p>
      </div>
    );
  }

  const { me } = state;
  return (
    <div className="space-y-4">
      <Card className="p-4">
        <p className="text-lg font-semibold">{me.user.displayName}</p>
        <p className="text-sm text-muted-foreground">{me.user.email}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {me.roles.map((role) => (
            <span key={role} className="rounded-full border border-border bg-background px-2.5 py-0.5 text-xs">
              {role}
            </span>
          ))}
        </div>
      </Card>
      <Button variant="secondary" className="w-full" onClick={handleSignOut} disabled={signingOut}>
        {signingOut ? "Signing out…" : "Sign out"}
      </Button>
    </div>
  );
}
