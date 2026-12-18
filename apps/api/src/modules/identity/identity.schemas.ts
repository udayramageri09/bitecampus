import { z } from "zod";

export const googleSignInSchema = z
  .object({
    credential: z.string().min(1),
  })
  .strict();

export const demoLoginSchema = z
  .object({
    role: z.enum(["STUDENT", "MAIN_ADMIN", "MEAL_ADMIN", "INVENTORY_ADMIN", "COUNTER_STAFF"]),
  })
  .strict();
