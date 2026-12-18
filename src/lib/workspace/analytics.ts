import type {
  ActivityLogRow,
  AggregateSurveillanceRow,
  ProjectRow,
  PublicationRow,
  ResearchReportRow,
} from "@/types/database";

export interface DashboardMetrics {
  totalProjects: number;
  totalReports: number;
  recentlyUpdatedProjectsCount: number;
  lastActivityAt: string | null;
}

export interface ExtendedDashboardMetrics extends DashboardMetrics {
  savedPublications: number;
}

export interface ActivitySeriesPoint {
  date: string;
  label: string;
  projects: number;
  reports: number;
}

export interface TimelineItem {
  id: string;
  kind: "project" | "report" | "publication" | "audit";
  title: string;
  subtitle: string;
  timestamp: string;
  href?: string;
}

export interface SurveillanceTimePoint {
  period: string;
  cases: number | null;
  recoveries: number | null;
  deaths: number | null;
}

export interface SurveillanceRegionPoint {
  region: string;
  cases: number | null;
  recoveries: number | null;
  deaths: number | null;
  recordCount: number;
}

export interface AnnualPublicationPoint {
  year: string;
  count: number;
}

export interface SourceCoveragePoint {
  source: string;
  count: number;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Computes real summary metrics from accessible database or demo records without fabricating values.
 */
export function computeDashboardMetrics(
  projects: ProjectRow[],
  reports: ResearchReportRow[],
  activityLogs: ActivityLogRow[],
  nowOrPublications: Date | PublicationRow[] = new Date(),
  publicationsOrNow: PublicationRow[] | Date = [],
): DashboardMetrics {
  const now =
    nowOrPublications instanceof Date
      ? nowOrPublications
      : publicationsOrNow instanceof Date
        ? publicationsOrNow
        : new Date();
  const publications = Array.isArray(nowOrPublications)
    ? nowOrPublications
    : Array.isArray(publicationsOrNow)
      ? publicationsOrNow
      : [];

  const cutoffMs = now.getTime() - SEVEN_DAYS_MS;

  const recentlyUpdatedProjectsCount = projects.filter((project) => {
    const updatedMs = Date.parse(project.updated_at);
    return Number.isFinite(updatedMs) && updatedMs >= cutoffMs;
  }).length;

  const candidateTimestamps = [
    ...projects.map((p) => p.updated_at),
    ...reports.map((r) => r.updated_at),
    ...publications.map((pub) => pub.updated_at),
    ...activityLogs.map((l) => l.created_at),
  ]
    .map((ts) => ({ raw: ts, ms: Date.parse(ts) }))
    .filter((entry) => Number.isFinite(entry.ms))
    .sort((a, b) => b.ms - a.ms);

  return {
    totalProjects: projects.length,
    totalReports: reports.length,
    recentlyUpdatedProjectsCount,
    lastActivityAt: candidateTimestamps[0]?.raw ?? null,
  };
}

export function computeExtendedDashboardMetrics(
  projects: ProjectRow[],
  reports: ResearchReportRow[],
  publications: PublicationRow[],
  activityLogs: ActivityLogRow[],
  now = new Date(),
): ExtendedDashboardMetrics {
  const base = computeDashboardMetrics(
    projects,
    reports,
    activityLogs,
    now,
    publications,
  );
  return {
    ...base,
    savedPublications: publications.length,
  };
}

/**
 * Aggregates real project and report activity by UTC calendar day for charting.
 * Returns an empty array when there are zero records so UI can render an honest empty state.
 */
export function buildActivitySeries(
  projects: ProjectRow[],
  reports: ResearchReportRow[],
): ActivitySeriesPoint[] {
  if (projects.length === 0 && reports.length === 0) {
    return [];
  }

  const buckets = new Map<string, { projects: number; reports: number }>();

  for (const project of projects) {
    const day = project.updated_at.slice(0, 10);
    if (!day) continue;
    const current = buckets.get(day) ?? { projects: 0, reports: 0 };
    current.projects += 1;
    buckets.set(day, current);
  }

  for (const report of reports) {
    const day = report.updated_at.slice(0, 10);
    if (!day) continue;
    const current = buckets.get(day) ?? { projects: 0, reports: 0 };
    current.reports += 1;
    buckets.set(day, current);
  }

  return Array.from(buckets.entries())
    .sort(([dayA], [dayB]) => dayA.localeCompare(dayB))
    .slice(-14)
    .map(([date, counts]) => ({
      date,
      label: formatShortUtcDate(date),
      projects: counts.projects,
      reports: counts.reports,
    }));
}

/**
 * Builds a unified chronological timeline from real database or demo records.
 */
export function buildActivityTimeline(
  projects: ProjectRow[],
  reports: ResearchReportRow[],
  activityLogs: ActivityLogRow[],
  limit = 12,
  publications: PublicationRow[] = [],
): TimelineItem[] {
  const items: TimelineItem[] = [
    ...projects.map((project) => ({
      id: `project-${project.id}`,
      kind: "project" as const,
      title: project.title,
      subtitle: `Project • ${project.status}`,
      timestamp: project.updated_at,
      href: `/projects/${project.id}`,
    })),
    ...reports.map((report) => ({
      id: `report-${report.id}`,
      kind: "report" as const,
      title: report.title,
      subtitle: `Report • ${report.visibility}`,
      timestamp: report.updated_at,
      href: `/projects/${report.project_id}`,
    })),
    ...publications.map((pub) => ({
      id: `publication-${pub.id}`,
      kind: "publication" as const,
      title: pub.title,
      subtitle: `Publication • ${pub.source_org}`,
      timestamp: pub.updated_at,
      href: pub.project_id ? `/projects/${pub.project_id}` : "/knowledge",
    })),
    ...activityLogs.map((log) => ({
      id: `audit-${log.id}`,
      kind: "audit" as const,
      title: log.action,
      subtitle: `Audit • ${log.resource_type}`,
      timestamp: log.created_at,
    })),
  ];

  return items
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
    .slice(0, limit);
}

/**
 * Sums optional nullable metrics while preserving all-missing groups as null (never 0).
 */
function sumNullableMetric(values: Array<number | null>): number | null {
  let sum = 0;
  let hasAnyNumeric = false;
  for (const val of values) {
    if (typeof val === "number" && Number.isFinite(val)) {
      sum += val;
      hasAnyNumeric = true;
    }
  }
  return hasAnyNumeric ? sum : null;
}

export function buildSurveillanceTimeSeries(
  rows: AggregateSurveillanceRow[],
): SurveillanceTimePoint[] {
  if (rows.length === 0) return [];

  const grouped = new Map<string, AggregateSurveillanceRow[]>();
  for (const row of rows) {
    const list = grouped.get(row.reporting_period) ?? [];
    list.push(row);
    grouped.set(row.reporting_period, list);
  }

  return Array.from(grouped.entries())
    .sort(([periodA], [periodB]) => periodA.localeCompare(periodB))
    .map(([period, group]) => ({
      period,
      cases: sumNullableMetric(group.map((r) => r.published_case_count)),
      recoveries: sumNullableMetric(
        group.map((r) => r.published_recovery_count),
      ),
      deaths: sumNullableMetric(group.map((r) => r.published_death_count)),
    }));
}

export function buildRegionComparisonSeries(
  rows: AggregateSurveillanceRow[],
): SurveillanceRegionPoint[] {
  if (rows.length === 0) return [];

  const grouped = new Map<string, AggregateSurveillanceRow[]>();
  for (const row of rows) {
    const key = `${row.state_or_region}, ${row.country}`;
    const list = grouped.get(key) ?? [];
    list.push(row);
    grouped.set(key, list);
  }

  return Array.from(grouped.entries())
    .sort(([regionA], [regionB]) => regionA.localeCompare(regionB))
    .map(([region, group]) => ({
      region,
      cases: sumNullableMetric(group.map((r) => r.published_case_count)),
      recoveries: sumNullableMetric(
        group.map((r) => r.published_recovery_count),
      ),
      deaths: sumNullableMetric(group.map((r) => r.published_death_count)),
      recordCount: group.length,
    }));
}

export function buildAnnualPublicationSeries(
  publications: Array<{ publication_date: string }>,
): AnnualPublicationPoint[] {
  const counts = new Map<string, number>();

  for (const pub of publications) {
    const match = pub.publication_date.match(/\b(19\d{2}|20\d{2})\b/);
    if (!match) continue;
    const year = match[1];
    counts.set(year, (counts.get(year) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .sort(([yA], [yB]) => yA.localeCompare(yB))
    .map(([year, count]) => ({ year, count }));
}

export function buildSourceCoverageSeries(
  surveillanceRows: AggregateSurveillanceRow[],
  publications: Array<{ source_org: string }>,
): SourceCoveragePoint[] {
  const counts = new Map<string, number>();

  for (const row of surveillanceRows) {
    const src = row.source_reference.trim();
    if (!src) continue;
    counts.set(src, (counts.get(src) ?? 0) + 1);
  }

  for (const pub of publications) {
    const org = pub.source_org.trim();
    if (!org) continue;
    counts.set(org, (counts.get(org) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([source, count]) => ({ source, count }));
}

function formatShortUtcDate(isoDay: string): string {
  const parsed = new Date(`${isoDay}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDay;
  }
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}
