import { resolve } from "node:path";
import { z } from "zod";

// Node's own loader, no dotenv dependency needed. NODE_ENV=test (set by Vitest) picks
// .env.test over .env, so tests run against the test database, never the dev one.
const repoRoot = resolve(import.meta.dirname, "../../../..");
const envFile = process.env.NODE_ENV === "test" ? ".env.test" : ".env";
try {
  process.loadEnvFile(resolve(repoRoot, envFile));
} catch (err) {
  // Missing file is fine where real env vars are set directly (e.g. a deployed host),
  // but warn loudly so a resolution bug doesn't silently fall through to a confusing
  // "DATABASE_URL is required" error further down.
  console.warn(`Could not load ${envFile} from ${repoRoot}:`, (err as Error).message);
}

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  WEB_ORIGIN: z.string().default("http://localhost:5173"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  // Auth (M2)
  SESSION_SECRET: z.string().min(1, "SESSION_SECRET is required"),
  GOOGLE_CLIENT_ID: z.string().optional(),
  // Comma-separated; empty means "deny everyone" (Q-01 safe default), never an invented allow-all.
  ALLOWED_EMAIL_DOMAINS: z.string().default(""),
  // Dev-only login stub (AUTHENTICATION_AND_AUTHORIZATION.md §7) — never in production.
  AUTH_DEV_STUB: z.coerce.boolean().default(false),
  // Public-demo mode (D-052) — may legitimately be true in the deployed demo, unlike AUTH_DEV_STUB.
  DEMO_MODE: z.coerce.boolean().default(false),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(source: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    console.error("Invalid environment configuration:");
    console.error(result.error.format());
    process.exit(1);
  }
  const parsed = result.data;

  if (parsed.AUTH_DEV_STUB && parsed.NODE_ENV === "production") {
    console.error("AUTH_DEV_STUB=true is not allowed when NODE_ENV=production.");
    process.exit(1);
  }

  return parsed;
}

export const env = loadEnv(process.env);

export const allowedEmailDomains: readonly string[] = env.ALLOWED_EMAIL_DOMAINS.split(",")
  .map((domain) => domain.trim().toLowerCase())
  .filter((domain) => domain.length > 0);
