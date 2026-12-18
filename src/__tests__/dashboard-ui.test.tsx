import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ActivityChart } from "@/components/workspace/activity-chart";
import { WorkspaceBrowser } from "@/components/workspace/workspace-browser";
import type { ProjectRow } from "@/types/database";

vi.mock("next/navigation", () => ({
  usePathname: () => "/workspace",
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock("@/hooks/use-bioscope-realtime", () => ({
  useBioScopeRealtime: () => ({ status: "subscribed", lastEventAt: null }),
}));

const SAMPLE_PROJECTS: ProjectRow[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    owner_id: "user-1",
    title: "Cardiovascular Educational Model",
    slug: "cardiovascular-model",
    description: "Anatomical teaching model",
    research_domain: "educational_imaging",
    status: "active",
    created_at: "2026-12-18T08:00:00.000Z",
    updated_at: "2026-12-18T09:00:00.000Z",
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    owner_id: "user-1",
    title: "Legacy Cohort Archive",
    slug: "legacy-cohort",
    description: "Archived aggregate study",
    research_domain: "epidemiology_aggregate",
    status: "archived",
    created_at: "2026-12-10T08:00:00.000Z",
    updated_at: "2026-12-12T09:00:00.000Z",
  },
];

describe("Phase 4 dashboard and workspace UI", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders DashboardShell with required nav links and disabled upcoming modules", () => {
    render(
      <DashboardShell
        pageTitle="Research Workspace"
        userEmail="meera@bioscope.org"
        userName="Dr. Meera"
        role="researcher"
      >
        <div>Workspace Body</div>
      </DashboardShell>,
    );

    expect(screen.getByRole("link", { name: "Overview" })).toBeDefined();
    expect(
      screen.getByRole("link", { name: "Research Workspace" }),
    ).toBeDefined();
    expect(
      screen.getByRole("heading", { name: "Research Workspace" }),
    ).toBeDefined();
    expect(
      screen.getByRole("link", { name: "Nipah Knowledge Hub" }),
    ).toBeDefined();
    expect(
      screen.getByRole("link", { name: "Dataset Registry" }),
    ).toBeDefined();
    expect(
      screen.getByRole("link", { name: "Historical Surveillance" }),
    ).toBeDefined();
    expect(
      screen.getByRole("link", { name: "Evaluation Dashboard" }),
    ).toBeDefined();
    expect(
      screen.getByRole("link", { name: "Report Centre" }),
    ).toBeDefined();
    expect(
      screen.getByRole("link", { name: "Research History" }),
    ).toBeDefined();
    expect(screen.getByText("Dr. Meera")).toBeDefined();

    const vizItem = screen
      .getByText("3D Anatomy Explorer")
      .closest("span[aria-disabled='true']");
    const aiItem = screen
      .getByText("AI Research Assistant")
      .closest("span[aria-disabled='true']");
    expect(vizItem).not.toBeNull();
    expect(aiItem).not.toBeNull();
  });

  it("filters projects by search and status and hides creation from Public Health Analysts", () => {
    const { rerender } = render(
      <WorkspaceBrowser
        projects={SAMPLE_PROJECTS}
        reports={[]}
        currentUserId="user-1"
        role="researcher"
        canCreateProject={true}
      />,
    );

    expect(screen.getByText("New Research Project")).toBeDefined();
    expect(screen.getByText("Cardiovascular Educational Model")).toBeDefined();
    expect(screen.getByText("Legacy Cohort Archive")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "archived" }));
    expect(screen.queryByText("Cardiovascular Educational Model")).toBeNull();
    expect(screen.getByText("Legacy Cohort Archive")).toBeDefined();

    rerender(
      <WorkspaceBrowser
        projects={[]}
        reports={[]}
        currentUserId="analyst-1"
        role="public_health_analyst"
        canCreateProject={false}
      />,
    );

    expect(screen.queryByText("New Research Project")).toBeNull();
    expect(
      screen.getByText("No research projects in your workspace yet"),
    ).toBeDefined();
  });

  it("renders an honest empty state in ActivityChart when no records exist", () => {
    render(<ActivityChart data={[]} canCreateProject={true} />);
    expect(
      screen.getByText("No project or report activity recorded yet"),
    ).toBeDefined();
    expect(screen.getByText("Create first project")).toBeDefined();
  });
});
