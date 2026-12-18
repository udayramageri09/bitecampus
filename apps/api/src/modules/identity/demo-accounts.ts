/** Synthetic, seed-provisioned accounts for the public demo (D-052). Never real
 * people; these emails never need to satisfy ALLOWED_EMAIL_DOMAINS because
 * demo-login bypasses the Google/domain/roster pipeline entirely by design.
 * The ONE source of truth — prisma/seed.ts and service.ts both import this instead
 * of keeping their own copies in sync by hand. */
export interface DemoAccount {
  email: string;
  displayName: string;
  roleKey: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { email: "demo.student@bitecampus.demo", displayName: "Demo Student", roleKey: "STUDENT" },
  { email: "demo.mainadmin@bitecampus.demo", displayName: "Demo Main Admin", roleKey: "MAIN_ADMIN" },
  { email: "demo.mealadmin@bitecampus.demo", displayName: "Demo Meal Admin", roleKey: "MEAL_ADMIN" },
  { email: "demo.inventoryadmin@bitecampus.demo", displayName: "Demo Inventory Admin", roleKey: "INVENTORY_ADMIN" },
  { email: "demo.counterstaff@bitecampus.demo", displayName: "Demo Counter Staff", roleKey: "COUNTER_STAFF" },
];

export const DEMO_ACCOUNT_EMAIL_BY_ROLE: Record<string, string> = Object.fromEntries(
  DEMO_ACCOUNTS.map((account) => [account.roleKey, account.email]),
);
