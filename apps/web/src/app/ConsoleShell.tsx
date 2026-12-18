import { useState } from "react";
import { LayoutDashboard, Users, ScrollText, ChevronLeft, ChevronRight } from "lucide-react";
import { NavLink, Outlet } from "react-router";
import { cn } from "../lib/cn";

const NAV_ITEMS = [
  { to: "/console/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/console/roster", label: "Roster", icon: Users },
  { to: "/console/audit", label: "Audit log", icon: ScrollText },
];

/** Desktop-first (1280px+), usable on tablet. Collapsible sidebar, top bar with a
 * date/slot switcher. DESIGN_SYSTEM.md §2. */
export function ConsoleShell() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex min-h-dvh bg-background">
      <aside
        className={cn(
          "flex shrink-0 flex-col border-r border-border bg-card transition-[width] duration-200 ease-out",
          collapsed ? "w-16" : "w-60",
        )}
      >
        <div className="flex h-14 items-center justify-between px-3">
          {!collapsed && <span className="truncate text-sm font-semibold">BiteCampus</span>}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-9 w-9 items-center justify-center rounded-input text-muted-foreground hover:bg-background"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
        <nav aria-label="Console" className="flex flex-col gap-1 px-2">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  "flex h-11 items-center gap-3 rounded-input px-3 text-sm transition-colors duration-150",
                  isActive ? "bg-brand/10 text-brand" : "text-foreground hover:bg-background",
                )
              }
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              {!collapsed && <span className="truncate">{label}</span>}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-border bg-card px-6">
          <span className="text-sm font-medium">
            {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
          </span>
          <select
            aria-label="Meal slot"
            className="h-9 rounded-input border border-border bg-background px-2 text-sm"
            defaultValue="all"
          >
            <option value="all">All slots</option>
            <option value="breakfast">Breakfast</option>
            <option value="lunch">Lunch</option>
            <option value="dinner">Dinner</option>
          </select>
        </header>
        <main className="mx-auto w-full max-w-[1440px] flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
