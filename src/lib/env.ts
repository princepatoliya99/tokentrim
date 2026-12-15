import { z } from "zod";

/**
 * Env validation that never breaks `next build` / CI when optional secrets
 * are absent: values are validated only when present. Server routes that
 * need a key check for it at request time and degrade gracefully
 * (e.g. AI_ENABLED=false or a missing LLM key -> manual-form fallback).
 */
const optionalString = z.string().min(1).optional().catch(undefined);

const envSchema = z.object({
  NEXT_PUBLIC_SITE_URL: optionalString,
  SUPABASE_URL: optionalString,
  SUPABASE_ANON_KEY: optionalString,
  SUPABASE_SERVICE_ROLE_KEY: optionalString,
  RESEND_API_KEY: optionalString,
  EMAIL_FROM: optionalString,
  UPSTASH_REDIS_REST_URL: optionalString,
  UPSTASH_REDIS_REST_TOKEN: optionalString,
  LLM_PROVIDER: optionalString,
  LLM_API_KEY: optionalString,
  LLM_MODEL: optionalString,
  AI_ENABLED: z
    .string()
    .optional()
    .transform((v) => v !== "false"),
  LLM_DAILY_BUDGET_USD: z.coerce.number().positive().max(5).catch(2),
  METERLINE_BOOKING_URL: optionalString,
});

export const env = envSchema.parse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
  UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
  LLM_PROVIDER: process.env.LLM_PROVIDER,
  LLM_API_KEY: process.env.LLM_API_KEY,
  LLM_MODEL: process.env.LLM_MODEL,
  AI_ENABLED: process.env.AI_ENABLED,
  LLM_DAILY_BUDGET_USD: process.env.LLM_DAILY_BUDGET_USD,
  METERLINE_BOOKING_URL: process.env.METERLINE_BOOKING_URL,
});
