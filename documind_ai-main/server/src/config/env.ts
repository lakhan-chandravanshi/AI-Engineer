import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const corsOriginSchema = z
  .string()
  .url()
  .refine((value) => {
    const parsedOrigin = new URL(value);
    return (
      (parsedOrigin.protocol === "http:" || parsedOrigin.protocol === "https:") &&
      parsedOrigin.pathname === "/" &&
      parsedOrigin.search.length === 0 &&
      parsedOrigin.hash.length === 0
    );
  }, "CORS entries must be HTTP(S) origins without paths")
  .transform((value) => new URL(value).origin);

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().url(),
  AI_API_KEY: z.string().min(1).optional(),
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:5173")
    .transform((value) => value.split(",").map((origin) => origin.trim()).filter(Boolean))
    .pipe(z.array(corsOriginSchema))
    .transform((origins) => [...new Set(origins)]),
  MAX_UPLOAD_FILE_SIZE_BYTES: z.coerce.number().int().positive().default(25 * 1024 * 1024),
});

const envResult = envSchema.safeParse(process.env);

if (!envResult.success) {
  throw new Error(`Invalid environment configuration: ${envResult.error.message}`);
}

export const env = envResult.data;
export type Environment = typeof env;
