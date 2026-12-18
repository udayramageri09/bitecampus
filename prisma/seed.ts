import { PrismaClient } from "@prisma/client";
import { DEMO_ACCOUNTS } from "../apps/api/src/modules/identity/demo-accounts.js";

const prisma = new PrismaClient();

// Baseline role model (D-043). HOSTEL_DIRECTOR, STAFF_MANAGER, GUEST, RECRUITER exist
// as roles but hold zero permissions until their V1.1/demo-specific ones are added.
const ROLES = [
  "STUDENT",
  "MAIN_ADMIN",
  "HOSTEL_DIRECTOR",
  "MEAL_ADMIN",
  "INVENTORY_ADMIN",
  "COUNTER_STAFF",
  "STAFF_MANAGER",
  "GUEST",
  "RECRUITER",
] as const;

const PERMISSIONS = [
  "meal.read",
  "booking.read.own",
  "coupon.read.own",
  "redemption.read.own",
  "booking.optout.own",
  "entry.qr.redeem.self",
  "feedback.create.own",
  "academic_year.manage",
  "roster.import",
  "roster.manage",
  "autobooking.run",
  "mealslot.config.manage",
  "mealservice.manage",
  "kitchen.plan.adjust",
  "ops.dashboard.read",
  "entry.assist",
  "gate.retry",
  "reconciliation.resolve",
  "booking.read.any",
  "feedback.read",
  "audit.read",
  "role.assign.staff",
  "role.assign.privileged",
  "terminal.manage",
  "simulator.control",
] as const;

// Pilot permission matrix (USER_ROLES_AND_PERMISSIONS.md §3).
const ROLE_PERMISSIONS: Record<string, readonly string[]> = {
  STUDENT: [
    "meal.read",
    "booking.read.own",
    "coupon.read.own",
    "redemption.read.own",
    "booking.optout.own",
    "entry.qr.redeem.self",
    "feedback.create.own",
  ],
  MAIN_ADMIN: [
    "meal.read",
    "academic_year.manage",
    "roster.import",
    "roster.manage",
    "autobooking.run",
    "ops.dashboard.read",
    "reconciliation.resolve",
    "booking.read.any",
    "feedback.read",
    "audit.read",
    "role.assign.staff",
    "role.assign.privileged",
    "terminal.manage",
    "simulator.control",
  ],
  MEAL_ADMIN: [
    "meal.read",
    "autobooking.run",
    "mealslot.config.manage",
    "mealservice.manage",
    "kitchen.plan.adjust",
    "ops.dashboard.read",
    "entry.assist",
    "gate.retry",
    "reconciliation.resolve",
    "booking.read.any",
    "feedback.read",
    "simulator.control",
  ],
  INVENTORY_ADMIN: ["meal.read", "kitchen.plan.adjust", "ops.dashboard.read", "feedback.read"],
  COUNTER_STAFF: ["meal.read", "ops.dashboard.read", "entry.assist", "gate.retry", "booking.read.any"],
};

async function main() {
  for (const key of ROLES) {
    await prisma.role.upsert({ where: { key }, create: { key }, update: {} });
  }
  for (const key of PERMISSIONS) {
    await prisma.permission.upsert({ where: { key }, create: { key }, update: {} });
  }

  for (const [roleKey, permissionKeys] of Object.entries(ROLE_PERMISSIONS)) {
    const role = await prisma.role.findUniqueOrThrow({ where: { key: roleKey } });
    for (const permissionKey of permissionKeys) {
      const permission = await prisma.permission.findUniqueOrThrow({ where: { key: permissionKey } });
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
        create: { roleId: role.id, permissionId: permission.id },
        update: {},
      });
    }
  }

  for (const account of DEMO_ACCOUNTS) {
    const user = await prisma.user.upsert({
      where: { email: account.email },
      create: { email: account.email, displayName: account.displayName },
      update: {},
    });
    const role = await prisma.role.findUniqueOrThrow({ where: { key: account.roleKey } });
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: role.id } },
      create: { userId: user.id, roleId: role.id },
      update: {},
    });
    if (account.roleKey === "STUDENT") {
      await prisma.student.upsert({
        where: { email: account.email },
        create: {
          rosterRef: `demo-${account.roleKey.toLowerCase()}`,
          email: account.email,
          displayName: account.displayName,
          userId: user.id,
          isDemo: true,
        },
        update: { userId: user.id },
      });
    }
  }

  console.log(`Seeded ${ROLES.length} roles, ${PERMISSIONS.length} permissions, ${DEMO_ACCOUNTS.length} demo accounts.`);
}

main()
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
