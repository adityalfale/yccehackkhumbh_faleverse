import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";
import { healthResponseSchema } from "@/types/health";

describe("GET /api/health", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns 200 with valid health payload and no-store caching", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");

    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");

    const json = await response.json();
    const parsed = healthResponseSchema.safeParse(json);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.status).toBe("ok");
      expect(parsed.data.service).toBe("bioscope");
      expect(parsed.data.environment).toEqual({
        supabaseConfigured: false,
        appUrlConfigured: false,
      });
    }
  });

  it("reports configured environment flags without exposing secret values", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://bioscope.example.com");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "public-anon-value");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "server-secret-value");

    const response = await GET();
    const rawText = await response.text();
    const json = JSON.parse(rawText);

    expect(json.environment).toEqual({
      supabaseConfigured: true,
      appUrlConfigured: true,
    });
    expect(rawText).not.toContain("server-secret-value");
    expect(rawText).not.toContain("public-anon-value");
    expect(rawText).not.toContain("https://example.supabase.co");
  });
});
