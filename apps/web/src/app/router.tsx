import { createBrowserRouter, Navigate } from "react-router";
import { StudentShell } from "./StudentShell";
import { SignInPage } from "../features/auth/SignInPage";
import { TodayPage } from "../features/student/TodayPage";
import { CouponsPage } from "../features/student/CouponsPage";
import { HistoryPage } from "../features/student/HistoryPage";
import { ProfilePage } from "../features/student/ProfilePage";

// Console and terminal are route-split so a student's bundle never contains them
// (DESIGN_SYSTEM.md §6.3). Only the sign-in page and student app load eagerly.
export const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/sign-in" replace /> },
  { path: "/sign-in", element: <SignInPage /> },
  {
    path: "/app",
    element: <StudentShell />,
    children: [
      { index: true, element: <Navigate to="today" replace /> },
      { path: "today", element: <TodayPage /> },
      { path: "coupons", element: <CouponsPage /> },
      { path: "history", element: <HistoryPage /> },
      { path: "profile", element: <ProfilePage /> },
    ],
  },
  {
    path: "/console",
    lazy: () => import("./ConsoleShell").then((m) => ({ Component: m.ConsoleShell })),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      {
        path: "dashboard",
        lazy: () => import("../features/console/DashboardPage").then((m) => ({ Component: m.DashboardPage })),
      },
      {
        path: "roster",
        lazy: () => import("../features/console/RosterPage").then((m) => ({ Component: m.RosterPage })),
      },
      {
        path: "audit",
        lazy: () => import("../features/console/AuditPage").then((m) => ({ Component: m.AuditPage })),
      },
    ],
  },
  {
    path: "/terminal",
    lazy: () => import("./TerminalShell").then((m) => ({ Component: m.TerminalShell })),
    children: [
      {
        index: true,
        lazy: () => import("../features/terminal/TerminalPage").then((m) => ({ Component: m.TerminalPage })),
      },
    ],
  },
]);
