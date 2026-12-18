import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().optional().or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional().or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional().or(z.literal("")),
});

export interface PublicEnvConfig {
  appUrl: string | null;
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
}

/**
 * Parses public environment variables without throwing on unconfigured local setups.
 */
export function getPublicEnvConfig(): PublicEnvConfig {
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });

  if (!parsed.success) {
    return {
      appUrl: null,
      supabaseUrl: null,
      supabaseAnonKey: null,
    };
  }

  return {
    appUrl: parsed.data.NEXT_PUBLIC_APP_URL || null,
    supabaseUrl: parsed.data.NEXT_PUBLIC_SUPABASE_URL || null,
    supabaseAnonKey: parsed.data.NEXT_PUBLIC_SUPABASE_ANON_KEY || null,
  };
}

/**
 * Reports boolean configuration readiness for health checks without exposing values.
 */
export function getEnvReadiness(): {
  supabaseConfigured: boolean;
  appUrlConfigured: boolean;
} {
  const config = getPublicEnvConfig();
  return {
    supabaseConfigured: Boolean(config.supabaseUrl && config.supabaseAnonKey),
    appUrlConfigured: Boolean(config.appUrl),
  };
}
