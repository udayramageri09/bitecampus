import { Outlet } from "react-router";

/** Landscape tablet/monitor, unattended device. Always dark regardless of the rest
 * of the app's theme — wrapping in .dark scopes our existing dark tokens here without
 * making it user-toggleable. DESIGN_SYSTEM.md §2. */
export function TerminalShell() {
  return (
    <div className="dark min-h-dvh bg-background text-foreground">
      <Outlet />
    </div>
  );
}
