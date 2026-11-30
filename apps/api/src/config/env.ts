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
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(source: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    console.error("Invalid environment configuration:");
    console.error(result.error.format());
    process.exit(1);
  }
  return result.data;
}

export const env = loadEnv(process.env);
