import { Home, Ticket, History, User } from "lucide-react";
import { NavLink, Outlet } from "react-router";
import { cn } from "../lib/cn";

const TABS = [
  { to: "/app/today", label: "Today", icon: Home },
  { to: "/app/coupons", label: "Coupons", icon: Ticket },
  { to: "/app/history", label: "History", icon: History },
  { to: "/app/profile", label: "Profile", icon: User },
];

/** Mobile-first (375px first), bottom tab bar, phone-sized. DESIGN_SYSTEM.md §2. */
export function StudentShell() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-background">
      <main className="flex-1 overflow-y-auto px-4 pb-24 pt-4">
        <Outlet />
      </main>
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 mx-auto flex max-w-md items-stretch border-t border-border bg-card"
      >
        {TABS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                "flex min-h-11 flex-1 flex-col items-center justify-center gap-1 py-2 text-xs transition-colors duration-150",
                isActive ? "text-brand" : "text-muted-foreground",
              )
            }
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
