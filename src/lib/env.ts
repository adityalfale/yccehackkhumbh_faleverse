import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().optional().or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional().or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .min(1)
    .optional()
    .or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional().or(z.literal("")),
});

export interface PublicEnvConfig {
  appUrl: string | null;
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
}

/**
 * Parses public environment variables without throwing on unconfigured local setups.
 * Supports both NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and legacy NEXT_PUBLIC_SUPABASE_ANON_KEY.
 */
export function getPublicEnvConfig(): PublicEnvConfig {
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });

  if (!parsed.success) {
    return {
      appUrl: null,
      supabaseUrl: null,
      supabaseAnonKey: null,
    };
  }

  const supabaseKey =
    parsed.data.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    parsed.data.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    null;

  return {
    appUrl: parsed.data.NEXT_PUBLIC_APP_URL || null,
    supabaseUrl: parsed.data.NEXT_PUBLIC_SUPABASE_URL || null,
    supabaseAnonKey: supabaseKey,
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

/**
 * Resolves the public application origin used for auth email verification and password reset callbacks.
 */
export function resolveAppOrigin(fallbackOrigin?: string): string {
  const { appUrl } = getPublicEnvConfig();
  if (appUrl) {
    return appUrl.replace(/\/+$/, "");
  }
  if (fallbackOrigin) {
    return fallbackOrigin.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
}

/**
 * Returns true only when hackathon demo mode is explicitly enabled via NEXT_PUBLIC_DEMO_MODE=true.
 */
export function isDemoModeEnabled(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "true";
}

/**
 * Validates and returns the standalone mobile VR viewer URL.
 * Rejects localhost/loopback addresses and non-HTTPS URLs so QR codes never embed local origins.
 */
export function resolveConfiguredVrUrl(explicitUrl?: string | null): string | null {
  const candidate = (explicitUrl ?? process.env.NEXT_PUBLIC_VR_URL ?? "").trim();
  if (!candidate) {
    return null;
  }

  try {
    const parsed = new URL(candidate);
    const hostname = parsed.hostname.toLowerCase();
    const isLoopback =
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "0.0.0.0" ||
      hostname === "::1" ||
      hostname.endsWith(".local");
    if (parsed.protocol !== "https:" || isLoopback) {
      return null;
    }
    return parsed.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}

/**
 * Server-only check for GEMINI_API_KEY configuration without reading or returning the secret.
 */
export function isGeminiConfigured(): boolean {
  if (typeof window !== "undefined" && process.env.NODE_ENV !== "test") {
    return false;
  }
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}
