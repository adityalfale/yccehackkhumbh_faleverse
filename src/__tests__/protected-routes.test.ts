import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as authCallbackGet } from "@/app/auth/callback/route";
import {
  evaluateRouteAccess,
  updateSessionAndGuardRoutes,
} from "@/lib/supabase/proxy";

describe("protected route and proxy behavior", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("redirects unauthenticated users away from /dashboard and /profile", () => {
    expect(
      evaluateRouteAccess({
        pathname: "/dashboard",
        isAuthenticated: false,
        supabaseConfigured: true,
      }),
    ).toEqual({
      action: "redirect",
      destination: "/login?redirectTo=%2Fdashboard",
    });

    expect(
      evaluateRouteAccess({
        pathname: "/profile",
        isAuthenticated: false,
        supabaseConfigured: false,
      }),
    ).toEqual({
      action: "redirect",
      destination: "/login?redirectTo=%2Fprofile&reason=unconfigured",
    });

    for (const protectedPath of [
      "/workspace",
      "/projects/123",
      "/history",
      "/settings",
      "/visualization",
      "/evaluation",
      "/assistant",
    ]) {
      expect(
        evaluateRouteAccess({
          pathname: protectedPath,
          isAuthenticated: false,
          supabaseConfigured: true,
        }),
      ).toEqual({
        action: "redirect",
        destination: `/login?redirectTo=${encodeURIComponent(protectedPath)}`,
      });
    }
  });

  it("redirects authenticated users from auth pages to /dashboard while allowing /reset-password", () => {
    expect(
      evaluateRouteAccess({
        pathname: "/login",
        isAuthenticated: true,
        supabaseConfigured: true,
      }),
    ).toEqual({
      action: "redirect",
      destination: "/dashboard",
    });

    expect(
      evaluateRouteAccess({
        pathname: "/register",
        isAuthenticated: true,
        supabaseConfigured: true,
      }),
    ).toEqual({
      action: "redirect",
      destination: "/dashboard",
    });

    expect(
      evaluateRouteAccess({
        pathname: "/reset-password",
        isAuthenticated: true,
        supabaseConfigured: true,
      }),
    ).toEqual({ action: "allow" });
  });

  it("allows authenticated access to protected routes", () => {
    expect(
      evaluateRouteAccess({
        pathname: "/dashboard",
        isAuthenticated: true,
        supabaseConfigured: true,
      }),
    ).toEqual({ action: "allow" });
  });

  it("handles missing Supabase env in proxy and auth callback without crashing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");

    const dashboardReq = new NextRequest("http://localhost:3000/dashboard");
    const dashboardRes = await updateSessionAndGuardRoutes(dashboardReq);
    expect(dashboardRes.status).toBe(307);
    expect(dashboardRes.headers.get("location")).toBe(
      "http://localhost:3000/login?redirectTo=%2Fdashboard&reason=unconfigured",
    );

    const homeReq = new NextRequest("http://localhost:3000/");
    const homeRes = await updateSessionAndGuardRoutes(homeReq);
    expect(homeRes.status).toBe(200);

    const callbackReq = new NextRequest(
      "http://localhost:3000/auth/callback?code=sample",
    );
    const callbackRes = await authCallbackGet(callbackReq);
    expect(callbackRes.status).toBe(307);
    expect(callbackRes.headers.get("location")).toBe(
      "http://localhost:3000/login?error=supabase_unconfigured",
    );
  });
});
