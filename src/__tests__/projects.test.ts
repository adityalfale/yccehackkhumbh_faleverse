import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildProjectSlug,
  createProjectSchema,
  updateProjectSchema,
} from "@/lib/workspace/validation";

const mockGetUser = vi.fn();
const mockFrom = vi.fn();
const mockRpc = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: mockFrom,
    rpc: mockRpc,
  })),
}));

describe("project validation and server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("builds valid PostgreSQL constraint slugs and validates project payloads", () => {
    const slug = buildProjectSlug("Thoracic & Cardiac Atlas!", "a1b2c");
    expect(slug).toBe("thoracic-cardiac-atlas-a1b2c");
    expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

    expect(
      createProjectSchema.safeParse({
        title: "Thoracic Atlas",
        description: "Aggregate imaging notes",
        researchDomain: "educational_imaging",
        status: "active",
      }).success,
    ).toBe(true);

    expect(
      updateProjectSchema.safeParse({
        projectId: "not-a-uuid",
        title: "X",
        researchDomain: "general_anatomy",
        status: "active",
      }).success,
    ).toBe(false);
  });

  it("blocks public_health_analyst from creating research projects", async () => {
    const { createProjectAction } = await import("@/app/actions/projects");

    mockGetUser.mockResolvedValue({
      data: { user: { id: "analyst-1" } },
      error: null,
    });
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          maybeSingle: vi.fn().mockResolvedValue({
            data: { role: "public_health_analyst", is_active: true },
            error: null,
          }),
        }),
      }),
    });

    const formData = new FormData();
    formData.set("title", "Unauthorized Project");
    formData.set("researchDomain", "general_anatomy");
    formData.set("status", "active");

    const result = await createProjectAction(
      { status: "idle", message: "" },
      formData,
    );

    expect(result.status).toBe("error");
    expect(result.message).toContain("Forbidden");
  });

  it("allows researchers to create owned projects and enforces ownership on archive", async () => {
    const { createProjectAction, toggleArchiveProjectAction } = await import(
      "@/app/actions/projects"
    );

    mockGetUser.mockResolvedValue({
      data: { user: { id: "researcher-1" } },
      error: null,
    });

    const createdId = "11111111-1111-4111-8111-111111111111";

    mockFrom.mockImplementation((table: string) => {
      if (table === "profiles") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: { role: "researcher", is_active: true },
                error: null,
              }),
            }),
          }),
        };
      }

      if (table === "projects") {
        return {
          insert: () => ({
            select: () => ({
              single: vi.fn().mockResolvedValue({
                data: { id: createdId, title: "Anatomy Atlas" },
                error: null,
              }),
            }),
          }),
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: createdId, owner_id: "other-researcher" },
                error: null,
              }),
            }),
          }),
        };
      }

      return {};
    });

    const createForm = new FormData();
    createForm.set("title", "Anatomy Atlas");
    createForm.set("researchDomain", "general_anatomy");
    createForm.set("status", "active");

    const createResult = await createProjectAction(
      { status: "idle", message: "" },
      createForm,
    );
    expect(createResult.status).toBe("success");
    expect(createResult.projectId).toBe(createdId);

    const archiveForm = new FormData();
    archiveForm.set("projectId", createdId);
    archiveForm.set("nextStatus", "archived");

    const archiveResult = await toggleArchiveProjectAction(
      { status: "idle", message: "" },
      archiveForm,
    );
    expect(archiveResult.status).toBe("error");
    expect(archiveResult.message).toContain("Forbidden");
  });
});
