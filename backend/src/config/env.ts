import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4243),
  SUPABASE_URL: z.string().url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  FRONTEND_ORIGINS: z.string().default(
    "http://localhost:8081,http://localhost:19006,http://localhost:3000"
  )
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Backend environment configuration is invalid.");
  console.error(result.error.flatten().fieldErrors);
  throw new Error("Invalid backend environment configuration.");
}

export const env = result.data;

export const allowedOrigins = env.FRONTEND_ORIGINS
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
