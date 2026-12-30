import { z } from "zod";

export const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  BETTER_AUTH_SECRET: z
    .string()
    .min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
  BETTER_AUTH_URL: z.string().url("BETTER_AUTH_URL must be a valid URL"),
  GOOGLE_CLIENT_ID: z.string().min(1, "GOOGLE_CLIENT_ID is required"),
  GOOGLE_CLIENT_SECRET: z.string().min(1, "GOOGLE_CLIENT_SECRET is required"),
  LIVEKIT_URL: z.string().url("LIVEKIT_URL must be a valid URL"),
  LIVEKIT_API_KEY: z.string().min(1, "LIVEKIT_API_KEY is required"),
  LIVEKIT_API_SECRET: z.string().min(1, "LIVEKIT_API_SECRET is required"),
  // Provider-agnostic OpenAI-compatible AI settings (defaults to Groq).
  AI_BASE_URL: z
    .string()
    .url("AI_BASE_URL must be a valid URL")
    .default("https://api.groq.com/openai/v1"),
  AI_API_KEY: z.string().min(1).optional(),
  AI_MODEL: z.string().min(1).default("llama-3.3-70b-versatile"),
});

export type Env = z.infer<typeof envSchema>;

/** Return true if an AI provider API key is configured. */
export function isAiConfigured(env: Pick<Env, "AI_API_KEY">): boolean {
  return Boolean(env.AI_API_KEY && env.AI_API_KEY.trim().length > 0);
}

/** Validate environment variables against `envSchema`. */
export function parseEnv(raw: Record<string, string | undefined>): Env {
  return envSchema.parse(raw);
}

let cachedEnv: Env | null = null;

/** Return validated process environment variables, caching on first access. */
export function getEnv(): Env {
  if (!cachedEnv) {
    cachedEnv = parseEnv(process.env);
  }
  return cachedEnv;
}
