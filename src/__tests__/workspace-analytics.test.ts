import { describe, expect, it } from "vitest";
import {
  buildActivitySeries,
  buildActivityTimeline,
  computeDashboardMetrics,
} from "@/lib/workspace/analytics";
import type {
  ActivityLogRow,
  ProjectRow,
  ResearchReportRow,
} from "@/types/database";

const SAMPLE_PROJECT: ProjectRow = {
  id: "11111111-1111-4111-8111-111111111111",
  owner_id: "22222222-2222-4222-8222-222222222222",
  title: "Thoracic Anatomy Atlas",
  slug: "thoracic-anatomy-atlas",
  description: "Educational anatomical cross-sections",
  research_domain: "educational_imaging",
  status: "active",
  created_at: "2026-12-15T10:00:00.000Z",
  updated_at: "2026-12-18T08:00:00.000Z",
};

const SAMPLE_OLD_PROJECT: ProjectRow = {
  ...SAMPLE_PROJECT,
  id: "33333333-3333-4333-8333-333333333333",
  title: "Archived Cohort Summary",
  slug: "archived-cohort-summary",
  status: "archived",
  created_at: "2026-12-01T10:00:00.000Z",
  updated_at: "2026-12-02T10:00:00.000Z",
};

const SAMPLE_REPORT: ResearchReportRow = {
  id: "44444444-4444-4444-8444-444444444444",
  project_id: SAMPLE_PROJECT.id,
  author_id: SAMPLE_PROJECT.owner_id,
  title: "Regional Summary Brief",
  summary: "Aggregate non-patient overview",
  report_type: "aggregate_summary",
  visibility: "authorized_analysts",
  is_exportable: true,
  aggregate_metadata: {},
  published_at: null,
  created_at: "2026-12-18T09:00:00.000Z",
  updated_at: "2026-12-18T09:30:00.000Z",
};

const SAMPLE_LOG: ActivityLogRow = {
  id: "55555555-5555-4555-8555-555555555555",
  actor_id: SAMPLE_PROJECT.owner_id,
  action: "project.created",
  resource_type: "projects",
  resource_id: SAMPLE_PROJECT.id,
  metadata: {},
  created_at: "2026-12-18T10:00:00.000Z",
};

describe("workspace analytics helpers", () => {
  it("returns zero metrics and empty series when database has no records", () => {
    expect(computeDashboardMetrics([], [], [])).toEqual({
      totalProjects: 0,
      totalReports: 0,
      recentlyUpdatedProjectsCount: 0,
      lastActivityAt: null,
    });
    expect(buildActivitySeries([], [])).toEqual([]);
    expect(buildActivityTimeline([], [], [])).toEqual([]);
  });

  it("computes real metrics, daily chart buckets, and sorted timeline from records", () => {
    const now = new Date("2026-12-18T12:00:00.000Z");
    const metrics = computeDashboardMetrics(
      [SAMPLE_PROJECT, SAMPLE_OLD_PROJECT],
      [SAMPLE_REPORT],
      [SAMPLE_LOG],
      now,
    );

    expect(metrics).toEqual({
      totalProjects: 2,
      totalReports: 1,
      recentlyUpdatedProjectsCount: 1,
      lastActivityAt: "2026-12-18T10:00:00.000Z",
    });

    const series = buildActivitySeries(
      [SAMPLE_PROJECT, SAMPLE_OLD_PROJECT],
      [SAMPLE_REPORT],
    );
    expect(series).toEqual([
      {
        date: "2026-12-02",
        label: "Dec 2",
        projects: 1,
        reports: 0,
      },
      {
        date: "2026-12-18",
        label: "Dec 18",
        projects: 1,
        reports: 1,
      },
    ]);

    const timeline = buildActivityTimeline(
      [SAMPLE_PROJECT],
      [SAMPLE_REPORT],
      [SAMPLE_LOG],
    );
    expect(timeline.map((item) => item.kind)).toEqual([
      "audit",
      "report",
      "project",
    ]);
  });
});
