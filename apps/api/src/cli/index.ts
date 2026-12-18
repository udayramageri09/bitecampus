import { prisma } from "../platform/db.js";

/** Bootstraps the first Main Admin (P-017). Never exposed over HTTP — run by hand:
 *   npm run cli -- create-main-admin --email <email>
 * Requires the Role table to already be seeded (prisma/seed.ts). */
async function createMainAdmin(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  const user = await prisma.user.upsert({
    where: { email: normalized },
    create: { email: normalized, displayName: normalized.split("@")[0] ?? normalized },
    update: {},
  });
  const role = await prisma.role.findUniqueOrThrow({ where: { key: "MAIN_ADMIN" } });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: user.id, roleId: role.id } },
    create: { userId: user.id, roleId: role.id },
    update: {},
  });
  console.log(`MAIN_ADMIN granted to ${normalized} (user ${user.id}).`);
}

function readFlag(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

async function main(): Promise<void> {
  const [command, ...rest] = process.argv.slice(2);

  if (command === "create-main-admin") {
    const email = readFlag(rest, "--email");
    if (!email) {
      console.error("Usage: npm run cli -- create-main-admin --email <email>");
      process.exitCode = 1;
      return;
    }
    await createMainAdmin(email);
    return;
  }

  console.error(`Unknown command: ${command ?? "(none)"}. Known commands: create-main-admin`);
  process.exitCode = 1;
}

main()
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
