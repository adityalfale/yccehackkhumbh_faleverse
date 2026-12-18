import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DemoLoginPanel } from "@/components/auth/demo-login-panel";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import {
  DEMO_SESSION_COOKIE,
  demoLoginSchema,
  parseDemoSessionCookie,
  serializeDemoSessionCookie,
  type DemoSession,
} from "@/lib/demo/session";
import {
  clearDemoWorkspaceData,
  createDemoProjectInStorage,
  readDemoWorkspace,
  toggleArchiveDemoProjectInStorage,
  updateDemoProjectInStorage,
} from "@/lib/demo/storage";
import {
  evaluateRouteAccess,
  updateSessionAndGuardRoutes,
} from "@/lib/supabase/proxy";

const mockCookieSet = vi.fn();
const mockCookieDelete = vi.fn();
const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});
const mockGetUser = vi.fn();
const mockSignOut = vi.fn();

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    set: mockCookieSet,
    delete: mockCookieDelete,
    get: () => undefined,
    getAll: () => [],
  })),
  headers: vi.fn(async () => new Headers()),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
  usePathname: () => "/dashboard",
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
      signOut: mockSignOut,
    },
  })),
}));

vi.mock("@/hooks/use-bioscope-realtime", () => ({
  useBioScopeRealtime: () => ({ status: "unconfigured", lastEventAt: null }),
}));

describe("Phase 4.1 Hackathon Demo Mode", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  it("validates demo login without password/OTP and blocks administrator role", () => {
    expect(
      demoLoginSchema.safeParse({
        fullName: "Dr. Ananya Rao",
        email: "ananya@hackathon.local",
        role: "researcher",
      }).success,
    ).toBe(true);

    expect(
      demoLoginSchema.safeParse({
        fullName: "Public Analyst",
        email: "analyst@health.org",
        role: "public_health_analyst",
      }).success,
    ).toBe(true);

    expect(
      demoLoginSchema.safeParse({
        fullName: "Admin Attempt",
        email: "admin@example.com",
        role: "administrator",
      }).success,
    ).toBe(false);

    const tamperedCookie = encodeURIComponent(
      JSON.stringify({
        sessionId: "demo-123",
        fullName: "Attacker",
        email: "a@b.com",
        role: "administrator",
        createdAt: "2026-12-18T10:00:00.000Z",
      }),
    );
    expect(parseDemoSessionCookie(tamperedCookie)).toBeNull();
  });

  it("creates an isolated demo session cookie and redirects immediately to /dashboard", async () => {
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "true");
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    const { enterDemoModeAction } = await import("@/app/actions/auth");
    const formData = new FormData();
    formData.set("fullName", "Dr. Ananya Rao");
    formData.set("email", "ananya@demo.local");
    formData.set("role", "researcher");

    await expect(
      enterDemoModeAction({ status: "idle", message: "" }, formData),
    ).rejects.toThrow("NEXT_REDIRECT:/dashboard");

    expect(mockCookieSet).toHaveBeenCalledTimes(1);
    const [cookieName, cookieValue] = mockCookieSet.mock.calls[0];
    expect(cookieName).toBe(DEMO_SESSION_COOKIE);
    const parsed = parseDemoSessionCookie(cookieValue);
    expect(parsed?.sessionId).toMatch(/^demo-/);
    expect(parsed?.fullName).toBe("Dr. Ananya Rao");
    expect(parsed?.email).toBe("ananya@demo.local");
    expect(parsed?.role).toBe("researcher");
  });

  it("blocks demo login when disabled or when a real Supabase account is active", async () => {
    const { enterDemoModeAction } = await import("@/app/actions/auth");

    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "false");
    const formData = new FormData();
    formData.set("fullName", "Demo User");
    formData.set("email", "demo@example.com");
    formData.set("role", "researcher");

    const disabledResult = await enterDemoModeAction(
      { status: "idle", message: "" },
      formData,
    );
    expect(disabledResult.status).toBe("error");

    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "true");
    mockGetUser.mockResolvedValue({
      data: { user: { id: "real-user-1" } },
      error: null,
    });

    const activeUserResult = await enterDemoModeAction(
      { status: "idle", message: "" },
      formData,
    );
    expect(activeUserResult.status).toBe("error");
    expect(activeUserResult.message).toContain("already active");
  });

  it("clears demo session cookie on logout and redirects to /login", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });
    const { signOutAction } = await import("@/app/actions/auth");

    await expect(signOutAction()).rejects.toThrow(
      "NEXT_REDIRECT:/login?loggedOut=1",
    );
    expect(mockCookieDelete).toHaveBeenCalledWith(DEMO_SESSION_COOKIE);
  });

  it("persists demo projects in isolated localStorage across reads and clears cleanly", () => {
    const sessionA: DemoSession = {
      sessionId: "demo-session-a",
      fullName: "Researcher A",
      email: "a@demo.local",
      role: "researcher",
      createdAt: "2026-12-18T10:00:00.000Z",
    };
    const sessionB: DemoSession = {
      ...sessionA,
      sessionId: "demo-session-b",
      fullName: "Researcher B",
    };

    const { project } = createDemoProjectInStorage(sessionA, {
      title: "Respiratory Anatomy Demo",
      description: "Educational cross-section study",
      researchDomain: "educational_imaging",
      status: "active",
    });

    expect(readDemoWorkspace(sessionA).projects).toHaveLength(1);
    expect(readDemoWorkspace(sessionB).projects).toHaveLength(0);

    updateDemoProjectInStorage(sessionA, {
      projectId: project.id,
      title: "Respiratory Anatomy Demo v2",
      description: "Updated",
      researchDomain: "general_anatomy",
      status: "active",
    });
    expect(readDemoWorkspace(sessionA).projects[0]?.title).toBe(
      "Respiratory Anatomy Demo v2",
    );

    toggleArchiveDemoProjectInStorage(sessionA, project.id, "archived");
    expect(readDemoWorkspace(sessionA).projects[0]?.status).toBe("archived");

    clearDemoWorkspaceData(sessionA);
    expect(readDemoWorkspace(sessionA).projects).toHaveLength(0);
  });

  it("enforces proxy protection unless NEXT_PUBLIC_DEMO_MODE=true and cookie is valid", async () => {
    expect(
      evaluateRouteAccess({
        pathname: "/dashboard",
        isAuthenticated: false,
        supabaseConfigured: false,
        isDemoSession: true,
      }),
    ).toEqual({ action: "allow" });

    const validCookie = serializeDemoSessionCookie({
      sessionId: "demo-proxy-1",
      fullName: "Demo Proxy",
      email: "proxy@demo.local",
      role: "researcher",
      createdAt: "2026-12-18T10:00:00.000Z",
    });

    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "false");

    const disabledReq = new NextRequest("http://localhost:3001/dashboard", {
      headers: { cookie: `${DEMO_SESSION_COOKIE}=${validCookie}` },
    });
    const disabledRes = await updateSessionAndGuardRoutes(disabledReq);
    expect(disabledRes.status).toBe(307);

    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "true");
    const enabledReq = new NextRequest("http://localhost:3001/dashboard", {
      headers: { cookie: `${DEMO_SESSION_COOKIE}=${validCookie}` },
    });
    const enabledRes = await updateSessionAndGuardRoutes(enabledReq);
    expect(enabledRes.status).toBe(200);
  });

  it("renders DemoLoginPanel when enabled and Demo Mode badge in DashboardShell", () => {
    const { rerender } = render(<DemoLoginPanel demoModeEnabled={false} />);
    expect(screen.queryByText("Continue in Demo Mode")).toBeNull();

    rerender(<DemoLoginPanel demoModeEnabled={true} />);
    fireEvent.click(
      screen.getByRole("button", { name: /Continue in Demo Mode/i }),
    );
    expect(screen.getByLabelText("Full Name")).toBeDefined();
    expect(screen.getByLabelText("Email Address")).toBeDefined();

    const radios = screen.getAllByRole("radio") as HTMLInputElement[];
    expect(radios.map((r) => r.value)).toEqual([
      "researcher",
      "public_health_analyst",
    ]);

    cleanup();
    render(
      <DashboardShell
        pageTitle="Overview"
        userEmail="ananya@demo.local"
        userName="Dr. Ananya Rao"
        role="researcher"
        isDemoMode={true}
      >
        <div>Demo Content</div>
      </DashboardShell>,
    );

    expect(screen.getByText("Demo Mode")).toBeDefined();
    expect(screen.getByText("Dr. Ananya Rao")).toBeDefined();
  });
});
