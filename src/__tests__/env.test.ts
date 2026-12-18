import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getEnvReadiness,
  getPublicEnvConfig,
  resolveAppOrigin,
} from "@/lib/env";

describe("env helpers", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns null fields when environment variables are empty", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");

    expect(getPublicEnvConfig()).toEqual({
      appUrl: null,
      supabaseUrl: null,
      supabaseAnonKey: null,
    });
    expect(getEnvReadiness()).toEqual({
      supabaseConfigured: false,
      appUrlConfigured: false,
    });
  });

  it("falls back safely when URL environment values are malformed", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "not-a-valid-url");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "also-invalid");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");

    expect(getPublicEnvConfig()).toEqual({
      appUrl: null,
      supabaseUrl: null,
      supabaseAnonKey: null,
    });
  });

  it("parses valid public configuration with legacy anon key", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");

    expect(getPublicEnvConfig()).toEqual({
      appUrl: "http://localhost:3000",
      supabaseUrl: "https://project.supabase.co",
      supabaseAnonKey: "anon-key",
    });
    expect(getEnvReadiness()).toEqual({
      supabaseConfigured: true,
      appUrlConfigured: true,
    });
  });

  it("supports Supabase publishable keys and resolves normalized app origin", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://yccehackkhumbhfaleverse.vercel.app/");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test_key");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");

    expect(getPublicEnvConfig()).toEqual({
      appUrl: "https://yccehackkhumbhfaleverse.vercel.app/",
      supabaseUrl: "https://project.supabase.co",
      supabaseAnonKey: "sb_publishable_test_key",
    });
    expect(getEnvReadiness()).toEqual({
      supabaseConfigured: true,
      appUrlConfigured: true,
    });
    expect(resolveAppOrigin()).toBe("https://yccehackkhumbhfaleverse.vercel.app");
  });
});
