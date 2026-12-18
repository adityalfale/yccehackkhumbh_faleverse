import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DatasetRegistryView } from "@/components/datasets/dataset-registry-view";
import { EvaluationDashboardView } from "@/components/evaluation/evaluation-dashboard-view";
import { KnowledgeHubView } from "@/components/knowledge/knowledge-hub-view";
import { SurveillanceDashboardView } from "@/components/surveillance/surveillance-dashboard-view";
import { ReportCentreView } from "@/components/workspace/report-centre-view";
import type { DemoSession } from "@/lib/demo/session";
import {
  addDemoDatasetMetadataInStorage,
  addDemoPublicationInStorage,
  clearDemoWorkspaceData,
  createDemoProjectInStorage,
  createDemoReportInStorage,
  importDemoSurveillanceRowsInStorage,
  readDemoWorkspace,
  saveDemoResearchNoteInStorage,
} from "@/lib/demo/storage";
import { REFERENCE_DATASET_CATALOG } from "@/lib/knowledge/nipah-catalog";
import {
  buildAnnualPublicationSeries,
  buildRegionComparisonSeries,
  buildSourceCoverageSeries,
  buildSurveillanceTimeSeries,
} from "@/lib/workspace/analytics";
import {
  validateAggregateSurveillanceCsv,
  validateSurveillanceCsvFileMeta,
} from "@/lib/workspace/csv-surveillance";
import {
  createDatasetMetadataSchema,
  createPublicationSchema,
} from "@/lib/workspace/validation";

vi.mock("next/navigation", () => ({
  usePathname: () => "/knowledge",
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock("@/hooks/use-bioscope-realtime", () => ({
  useBioScopeRealtime: () => ({ status: "unconfigured", lastEventAt: null }),
}));

const DEMO_SESSION_A: DemoSession = {
  sessionId: "demo-phase5-a",
  fullName: "Dr. Kavya Nair",
  email: "kavya@nipah.local",
  role: "researcher",
  createdAt: "2026-12-18T10:00:00.000Z",
};

const DEMO_SESSION_B: DemoSession = {
  ...DEMO_SESSION_A,
  sessionId: "demo-phase5-b",
};

describe("Phase 5 Nipah Evidence, CSV Validation & UI", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("validates aggregate CSVs, preserves missing values as null, detects duplicates, and blocks PII/sequences", () => {
    expect(validateSurveillanceCsvFileMeta("nipah.fasta")).toContain(
      "Unsupported file type",
    );
    expect(validateSurveillanceCsvFileMeta("nipah-2023.csv")).toBeNull();

    const validCsv = [
      "reporting_period,country,state_or_region,published_case_count,published_recovery_count,published_death_count,source_reference",
      "2023-09,India,Kerala,6,4,2,WHO 2023-DON490",
      "2018-05,India,Kerala,18,NA,,WHO Bulletin",
    ].join("\n");

    const validReport = validateAggregateSurveillanceCsv(validCsv);
    expect(validReport.valid).toBe(true);
    expect(validReport.validRows).toHaveLength(2);
    expect(validReport.missingNumericValueCount).toBe(2);
    expect(validReport.validRows[1].published_recovery_count).toBeNull();
    expect(validReport.validRows[1].published_death_count).toBeNull();

    const duplicateCsv = [
      "reporting_period,country,state_or_region,published_case_count,source_reference",
      "2023-09,India,Kerala,6,WHO 2023-DON490",
      "2023-09,India,Kerala,6,WHO 2023-DON490",
    ].join("\n");
    const dupReport = validateAggregateSurveillanceCsv(duplicateCsv);
    expect(dupReport.valid).toBe(false);
    expect(dupReport.duplicateCount).toBe(1);

    const piiSequenceCsv = [
      "reporting_period,country,state_or_region,patient_name,fasta_sequence,source_reference",
      "2023-09,India,Kerala,John Doe,ATCG,WHO",
    ].join("\n");
    const blockedReport = validateAggregateSurveillanceCsv(piiSequenceCsv);
    expect(blockedReport.valid).toBe(false);
    expect(blockedReport.blockedColumns).toEqual([
      "patient_name",
      "fasta_sequence",
    ]);
  });

  it("computes surveillance chart series without converting missing values to zero", () => {
    const imported = importDemoSurveillanceRowsInStorage(
      DEMO_SESSION_A,
      "proj-1",
      [
        {
          reporting_period: "2023-09",
          country: "India",
          state_or_region: "Kerala",
          published_case_count: 6,
          published_recovery_count: null,
          published_death_count: 2,
          source_reference: "WHO 2023-DON490",
        },
        {
          reporting_period: "2018-05",
          country: "India",
          state_or_region: "Kerala",
          published_case_count: 18,
          published_recovery_count: 1,
          published_death_count: 17,
          source_reference: "ICMR/WHO",
        },
      ],
    );
    expect(imported.insertedCount).toBe(2);

    const rows = readDemoWorkspace(DEMO_SESSION_A).surveillanceRecords;
    const timeSeries = buildSurveillanceTimeSeries(rows);
    expect(timeSeries[0].period).toBe("2018-05");
    expect(timeSeries[1].period).toBe("2023-09");
    expect(timeSeries[1].recoveries).toBeNull();

    const regionSeries = buildRegionComparisonSeries(rows);
    expect(regionSeries[0].region).toBe("Kerala, India");
    expect(regionSeries[0].cases).toBe(24);

    const annual = buildAnnualPublicationSeries([
      { publication_date: "2023" },
      { publication_date: "Unavailable" },
    ]);
    expect(annual).toEqual([{ year: "2023", count: 1 }]);

    const coverage = buildSourceCoverageSeries(rows, [
      { source_org: "World Health Organization (WHO)" },
    ]);
    expect(coverage.length).toBe(3);
  });

  it("validates publications and dataset metadata and keeps Demo Mode isolated", () => {
    expect(
      createPublicationSchema.safeParse({
        title: "WHO Nipah Fact Sheet",
        sourceOrg: "WHO",
        sourceUrl: "https://www.who.int/news-room/fact-sheets/detail/nipah-virus",
        category: "overview",
      }).success,
    ).toBe(true);

    expect(
      createDatasetMetadataSchema.safeParse({
        datasetName: "WHO DON 2023",
        publishingOrg: "WHO",
        category: "historical_public_health",
        sourceReference: "https://www.who.int/emergencies/disease-outbreak-news/item/2023-DON490",
      }).success,
    ).toBe(true);

    expect(
      REFERENCE_DATASET_CATALOG.every(
        (d) =>
          d.verificationStatus === "verified_source" ||
          d.verificationStatus === "available_reference" ||
          d.verificationStatus === "missing_information",
      ),
    ).toBe(true);

    const { project } = createDemoProjectInStorage(DEMO_SESSION_A, {
      title: "Kerala Nipah Review",
      description: "Evidence synthesis",
      researchDomain: "epidemiology_aggregate",
      status: "active",
    });

    addDemoPublicationInStorage(DEMO_SESSION_A, {
      projectId: project.id,
      title: "WHO Nipah Fact Sheet",
      sourceOrg: "WHO",
      publicationDate: "Unavailable",
      sourceUrl: "https://www.who.int/news-room/fact-sheets/detail/nipah-virus",
      summary: "Authoritative overview",
      category: "overview",
      lastReviewedDate: "2026-12-18",
    });

    addDemoDatasetMetadataInStorage(DEMO_SESSION_A, {
      projectId: project.id,
      datasetName: "Custom Reference",
      publishingOrg: "ICMR",
      category: "published_literature",
      description: "Test description",
      publicationDate: "2024",
      version: "1.0",
      citation: "ICMR 2024",
      licence: "Unavailable",
      sourceReference: "https://www.icmr.gov.in/",
      verificationStatus: "available_reference",
      lastUpdatedDate: "2026-12-18",
    });

    const note = saveDemoResearchNoteInStorage(DEMO_SESSION_A, {
      projectId: project.id,
      title: "Surveillance note",
      content: "Aggregate review note",
    });
    saveDemoResearchNoteInStorage(DEMO_SESSION_A, {
      noteId: note.id,
      projectId: project.id,
      title: "Surveillance note updated",
      content: "Updated content",
    });

    createDemoReportInStorage(DEMO_SESSION_A, {
      projectId: project.id,
      title: "Annual Brief",
      summary: "Aggregate non-patient summary report.",
      reportType: "aggregate_summary",
      visibility: "authorized_analysts",
      isExportable: true,
    });

    const wsA = readDemoWorkspace(DEMO_SESSION_A);
    expect(wsA.publications).toHaveLength(1);
    expect(wsA.datasetMetadata).toHaveLength(1);
    expect(wsA.researchNotes[0].title).toBe("Surveillance note updated");
    expect(wsA.reports).toHaveLength(1);

    const wsB = readDemoWorkspace(DEMO_SESSION_B);
    expect(wsB.publications).toHaveLength(0);
    expect(wsB.reports).toHaveLength(0);

    clearDemoWorkspaceData(DEMO_SESSION_A);
    expect(readDemoWorkspace(DEMO_SESSION_A).publications).toHaveLength(0);
  });

  it("renders Knowledge Hub, Dataset Registry, Surveillance, Evaluation, and Report Centre empty states", () => {
    render(
      <KnowledgeHubView
        userEmail="kavya@nipah.local"
        userName="Dr. Kavya"
        role="researcher"
        demoSession={DEMO_SESSION_A}
      />,
    );
    expect(screen.getByText("Nipah virus — Fact sheet")).toBeDefined();
    const searchInput = screen.getByLabelText("Search Nipah publications");
    fireEvent.change(searchInput, { target: { value: "2023-DON490" } });
    expect(
      screen.getByText(
        "Nipah virus disease — India (Disease Outbreak News 2023-DON490)",
      ),
    ).toBeDefined();

    cleanup();
    render(
      <DatasetRegistryView
        userEmail="kavya@nipah.local"
        userName="Dr. Kavya"
        role="researcher"
        demoSession={DEMO_SESSION_A}
      />,
    );
    expect(
      screen.getByText("WHO Nipah Virus Public Health Fact Sheet"),
    ).toBeDefined();

    cleanup();
    render(
      <SurveillanceDashboardView
        userEmail="kavya@nipah.local"
        userName="Dr. Kavya"
        role="researcher"
        demoSession={DEMO_SESSION_A}
      />,
    );
    expect(
      screen.getByText(
        "No historical aggregate surveillance records imported yet",
      ),
    ).toBeDefined();

    cleanup();
    render(
      <EvaluationDashboardView
        userEmail="kavya@nipah.local"
        userName="Dr. Kavya"
        role="researcher"
        demoSession={DEMO_SESSION_A}
      />,
    );
    expect(
      screen.getByText("No published evaluation metrics imported yet"),
    ).toBeDefined();

    cleanup();
    render(
      <ReportCentreView
        userEmail="kavya@nipah.local"
        userName="Dr. Kavya"
        role="researcher"
        demoSession={DEMO_SESSION_A}
      />,
    );
    expect(
      screen.getByText("Create a project before generating a report"),
    ).toBeDefined();
  });
});
