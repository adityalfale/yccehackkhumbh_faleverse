import { beforeEach, describe, expect, it, vi } from "vitest";
import { evaluateRouteAccess } from "@/lib/supabase/proxy";
import {
  authorizeMcpToolCall,
  BIOSCOPE_MCP_TOOLS,
} from "@/services/mcp-tools";

const mockGetUser = vi.fn();
const mockFrom = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: mockFrom,
  })),
}));

describe("Phase 5 protected routes, RBAC server actions & MCP contracts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("protects new Phase 5 routes when unauthenticated", () => {
    for (const path of [
      "/knowledge",
      "/datasets",
      "/surveillance",
      "/reports",
    ]) {
      expect(
        evaluateRouteAccess({
          pathname: path,
          isAuthenticated: false,
          supabaseConfigured: true,
        }),
      ).toEqual({
        action: "redirect",
        destination: `/login?redirectTo=${encodeURIComponent(path)}`,
      });
    }
  });

  it("blocks public_health_analyst from mutating publications, datasets, notes, CSV imports, and reports", async () => {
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

    const {
      addPublicationAction,
      addDatasetMetadataAction,
      saveResearchNoteAction,
      importAggregateSurveillanceAction,
      createReportAction,
    } = await import("@/app/actions/evidence");

    const pubFd = new FormData();
    pubFd.set("title", "WHO Nipah");
    pubFd.set("sourceOrg", "WHO");
    pubFd.set("sourceUrl", "https://www.who.int/news-room/fact-sheets/detail/nipah-virus");
    expect((await addPublicationAction({ status: "idle", message: "" }, pubFd)).message).toContain(
      "Forbidden",
    );

    const dsFd = new FormData();
    dsFd.set("datasetName", "Test Dataset");
    dsFd.set("publishingOrg", "WHO");
    dsFd.set("category", "published_literature");
    dsFd.set("sourceReference", "https://www.who.int/");
    expect((await addDatasetMetadataAction({ status: "idle", message: "" }, dsFd)).message).toContain(
      "Forbidden",
    );

    const noteFd = new FormData();
    noteFd.set("projectId", "11111111-1111-4111-8111-111111111111");
    noteFd.set("title", "Note");
    expect((await saveResearchNoteAction({ status: "idle", message: "" }, noteFd)).message).toContain(
      "Forbidden",
    );

    const csvFd = new FormData();
    csvFd.set("projectId", "11111111-1111-4111-8111-111111111111");
    csvFd.set(
      "csvText",
      "reporting_period,country,state_or_region,published_case_count,source_reference\n2023-09,India,Kerala,6,WHO",
    );
    expect(
      (await importAggregateSurveillanceAction({ status: "idle", message: "" }, csvFd)).message,
    ).toContain("Forbidden");

    const repFd = new FormData();
    repFd.set("projectId", "11111111-1111-4111-8111-111111111111");
    repFd.set("title", "Report");
    repFd.set("summary", "Aggregate Nipah summary report content.");
    expect((await createReportAction({ status: "idle", message: "" }, repFd)).message).toContain(
      "Forbidden",
    );
  });

  it("enforces read-only MCP tool interface permissions", () => {
    expect(BIOSCOPE_MCP_TOOLS).toHaveLength(7);
    expect(BIOSCOPE_MCP_TOOLS.every((t) => t.readOnly === true)).toBe(true);

    expect(
      authorizeMcpToolCall(
        { userId: "u1", role: "researcher", isDemoMode: false },
        "list_research_projects",
      ).allowed,
    ).toBe(true);

    expect(
      authorizeMcpToolCall(
        { userId: "u2", role: "public_health_analyst", isDemoMode: true },
        "explain_evaluation_metrics",
      ).allowed,
    ).toBe(true);

    expect(
      authorizeMcpToolCall(
        { userId: "anon", role: null, isDemoMode: false },
        "get_dashboard_statistics",
      ).allowed,
    ).toBe(false);
  });
});
