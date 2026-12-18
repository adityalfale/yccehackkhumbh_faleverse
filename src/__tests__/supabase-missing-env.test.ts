import { afterEach, describe, expect, it, vi } from "vitest";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

describe("missing Supabase environment handling", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns null from createSupabaseBrowserClient when env vars are missing", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");

    expect(createSupabaseBrowserClient()).toBeNull();
  });

  it("returns null from createSupabaseServerClient and unconfigured context when env vars are missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");

    const { createSupabaseServerClient } = await import("@/lib/supabase/server");
    const { getAuthenticatedContext } = await import("@/lib/auth/server");

    await expect(createSupabaseServerClient()).resolves.toBeNull();
    await expect(getAuthenticatedContext()).resolves.toEqual({
      configured: false,
      user: null,
      profile: null,
      preferences: null,
      schemaError: null,
      isDemoMode: false,
      demoSession: null,
    });
  });
});
