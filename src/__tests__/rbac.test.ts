import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  canManageUserRoles,
  canSelfAssignRole,
  getPermissionsForRole,
  hasPermission,
} from "@/lib/auth/rbac";

const mockGetUser = vi.fn();
const mockProfileSelect = vi.fn();
const mockFrom = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
    },
    from: mockFrom,
  })),
}));

describe("role-based access control", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("enforces researcher, public_health_analyst, and administrator capabilities", () => {
    expect(hasPermission("researcher", "projects:create")).toBe(true);
    expect(hasPermission("researcher", "reports:manage_authorized")).toBe(true);
    expect(hasPermission("researcher", "visualizations:educational")).toBe(true);
    expect(hasPermission("researcher", "users:manage")).toBe(false);
    expect(hasPermission("researcher", "audit_logs:view")).toBe(false);

    expect(hasPermission("public_health_analyst", "projects:create")).toBe(false);
    expect(
      hasPermission("public_health_analyst", "reports:view_authorized"),
    ).toBe(true);
    expect(
      hasPermission("public_health_analyst", "stats:view_aggregate"),
    ).toBe(true);
    expect(
      hasPermission("public_health_analyst", "reports:export_permitted"),
    ).toBe(true);
    expect(hasPermission("public_health_analyst", "users:manage")).toBe(false);

    expect(hasPermission("administrator", "users:manage")).toBe(true);
    expect(hasPermission("administrator", "audit_logs:view")).toBe(true);
    expect(getPermissionsForRole("administrator").length).toBeGreaterThan(
      getPermissionsForRole("public_health_analyst").length,
    );

    expect(hasPermission(null, "reports:view_authorized")).toBe(false);
  });

  it("prevents self-assignment of administrator role", () => {
    expect(canSelfAssignRole("researcher")).toBe(true);
    expect(canSelfAssignRole("public_health_analyst")).toBe(true);
    expect(canSelfAssignRole("administrator")).toBe(false);

    expect(canManageUserRoles("researcher")).toBe(false);
    expect(canManageUserRoles("public_health_analyst")).toBe(false);
    expect(canManageUserRoles("administrator")).toBe(true);
  });

  it("blocks non-admin callers in adminUpdateUserRoleAction on the server", async () => {
    const { adminUpdateUserRoleAction } = await import("@/app/actions/workspace");

    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });
    mockProfileSelect.mockResolvedValue({
      data: { role: "researcher", is_active: true },
      error: null,
    });
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          maybeSingle: mockProfileSelect,
        }),
      }),
    });

    const formData = new FormData();
    formData.set("targetUserId", "550e8400-e29b-41d4-a716-446655440000");
    formData.set("role", "administrator");
    formData.set("isActive", "true");

    const result = await adminUpdateUserRoleAction(
      { status: "idle", message: "" },
      formData,
    );

    expect(result.status).toBe("error");
    expect(result.message).toContain("Forbidden");
  });
});
