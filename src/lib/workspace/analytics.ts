import type {
  ActivityLogRow,
  ProjectRow,
  ResearchReportRow,
} from "@/types/database";

export interface DashboardMetrics {
  totalProjects: number;
  totalReports: number;
  recentlyUpdatedProjectsCount: number;
  lastActivityAt: string | null;
}

export interface ActivitySeriesPoint {
  date: string;
  label: string;
  projects: number;
  reports: number;
}

export interface TimelineItem {
  id: string;
  kind: "project" | "report" | "audit";
  title: string;
  subtitle: string;
  timestamp: string;
  href?: string;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Computes real summary metrics from accessible database records without fabricating values.
 */
export function computeDashboardMetrics(
  projects: ProjectRow[],
  reports: ResearchReportRow[],
  activityLogs: ActivityLogRow[],
  now = new Date(),
): DashboardMetrics {
  const cutoffMs = now.getTime() - SEVEN_DAYS_MS;

  const recentlyUpdatedProjectsCount = projects.filter((project) => {
    const updatedMs = Date.parse(project.updated_at);
    return Number.isFinite(updatedMs) && updatedMs >= cutoffMs;
  }).length;

  const candidateTimestamps = [
    ...projects.map((p) => p.updated_at),
    ...reports.map((r) => r.updated_at),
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
 * Builds a unified chronological timeline from real database rows.
 */
export function buildActivityTimeline(
  projects: ProjectRow[],
  reports: ResearchReportRow[],
  activityLogs: ActivityLogRow[],
  limit = 12,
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
