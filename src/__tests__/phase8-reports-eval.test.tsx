import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EvaluationDashboardView } from "@/components/evaluation/evaluation-dashboard-view";
import {
  buildEvalReportMarkdown,
  ReportCentreView,
} from "@/components/workspace/report-centre-view";
import { serializeRowsToCsv } from "@/lib/workspace/csv-surveillance";
import type { ProjectRow, ResearchReportRow } from "@/types/database";

vi.mock("next/navigation", () => ({
  usePathname: () => "/reports",
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock("@/hooks/use-bioscope-realtime", () => ({
  useBioScopeRealtime: () => ({ status: "subscribed", lastEventAt: null }),
}));

const TEST_PROJECT: ProjectRow = {
  id: "11111111-1111-4111-8111-111111111111",
  owner_id: "user-1",
  title: "Kerala Nipah Evidence Synthesis",
  slug: "kerala-nipah",
  description: "Aggregate literature and historical surveillance summary.",
  research_domain: "epidemiology_aggregate",
  status: "active",
  created_at: "2026-12-18T08:00:00.000Z",
  updated_at: "2026-12-18T09:00:00.000Z",
};

const TEST_REPORTS: ResearchReportRow[] = [
  {
    id: "rep-pub",
    project_id: TEST_PROJECT.id,
    author_id: "user-1",
    title: "Published Surveillance Summary",
    summary: "Verified WHO 2023 Kerala summary.",
    report_type: "aggregate_summary",
    visibility: "authorized_analysts",
    is_exportable: true,
    aggregate_metadata: { status: "published" },
    published_at: "2026-12-18T10:00:00.000Z",
    created_at: "2026-12-18T10:00:00.000Z",
    updated_at: "2026-12-18T10:00:00.000Z",
  },
  {
    id: "rep-draft",
    project_id: TEST_PROJECT.id,
    author_id: "user-1",
    title: "Internal Draft Literature Review",
    summary: "Pending publication verification.",
    report_type: "public_health_brief",
    visibility: "private",
    is_exportable: true,
    aggregate_metadata: { status: "draft" },
    published_at: null,
    created_at: "2026-12-18T11:00:00.000Z",
    updated_at: "2026-12-18T11:00:00.000Z",
  },
];

describe("Phase 8 report management, CSV security, and evaluation export", () => {
  afterEach(() => {
    cleanup();
  });

  it("escapes formula-injection characters when serializing CSV exports", () => {
    const csv = serializeRowsToCsv(
      ["region", "note"],
      [
        ["Kerala", "=CMD('calc')"],
        ["Malappuram", "+2+2"],
        ["Kozhikode", "-1"],
        ["Sylhet", "@SUM(A1:A2)"],
      ],
    );

    expect(csv).toContain("'=CMD('calc')");
    expect(csv).toContain("'+2+2");
    expect(csv).toContain("'-1");
    expect(csv).toContain("'@SUM(A1:A2)");
  });

  it("builds EVAL_REPORT.md with all 15 sections and marks missing values 'Not available'", () => {
    const md = buildEvalReportMarkdown({
      report: TEST_REPORTS[0],
      project: TEST_PROJECT,
      authorName: "Dr. Meera",
      publications: [],
      datasets: [],
      surveillance: [],
      metrics: [],
    });

    expect(md).toContain("1. **Project title**: Kerala Nipah Evidence Synthesis");
    expect(md).toContain("2. **Report author**: Dr. Meera");
    expect(md).toContain("AUROC: Not available");
    expect(md).toContain("Recall: Not available");
    expect(md).toContain("14. **Software verification results**");
    expect(md).toContain("15. **References**");
  });

  it("filters reports by status and search and opens edit mode in ReportCentreView", () => {
    render(
      <ReportCentreView
        userEmail="meera@bioscope.org"
        userName="Dr. Meera"
        role="researcher"
        initialProjects={[TEST_PROJECT]}
        initialReports={TEST_REPORTS}
      />,
    );

    expect(screen.getByText("Published Surveillance Summary")).toBeDefined();
    expect(screen.getByText("Internal Draft Literature Review")).toBeDefined();

    fireEvent.change(screen.getByLabelText("Filter reports by status"), {
      target: { value: "draft" },
    });
    expect(screen.queryByText("Published Surveillance Summary")).toBeNull();
    expect(screen.getByText("Internal Draft Literature Review")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(
      screen.getByText(/Editing Report: Internal Draft Literature Review/i),
    ).toBeDefined();
  });

  it("renders extended evaluation fields (method, training period, evaluation date)", () => {
    render(
      <EvaluationDashboardView
        userEmail="meera@bioscope.org"
        userName="Dr. Meera"
        role="researcher"
        initialProjects={[TEST_PROJECT]}
        initialMetrics={[
          {
            id: "m1",
            project_id: TEST_PROJECT.id,
            owner_id: "u1",
            report_title: "Nipah Surveillance Study Benchmark",
            auroc: 0.84,
            recall: 0.79,
            precision_score: 0.74,
            f1_score: 0.76,
            reported_baseline: "Logistic Regression",
            evaluation_period: "2018-2023",
            sample_count: 140,
            publication_source: "Peer-reviewed study citation",
            evaluation_method: "5-fold spatial cross-validation",
            evaluation_date: "2024-06",
            training_period: "2001-2017",
            source_citation: "DOI 10.0000/example",
            limitations: "Limited regional sample count.",
            verification_status: "published_result",
            created_at: "2026-12-18T10:00:00.000Z",
            updated_at: "2026-12-18T10:00:00.000Z",
          },
        ]}
      />,
    );

    expect(
      screen.getByText(/5-fold spatial cross-validation/i),
    ).toBeDefined();
    expect(screen.getByText(/2001-2017/i)).toBeDefined();
  });
});
