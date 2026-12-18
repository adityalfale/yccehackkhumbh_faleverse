import type { DemoSession } from "@/lib/demo/session";
import { clearDemoUploadsFromIndexedDb } from "@/lib/upload/indexeddb";
import type { ParsedSurveillanceRow } from "@/lib/workspace/csv-surveillance";
import {
  buildProjectSlug,
  type CreateProjectInput,
  type ProjectStatusOption,
  type UpdateProjectInput,
} from "@/lib/workspace/validation";
import type {
  ActivityLogRow,
  AggregateSurveillanceRow,
  BookmarkResourceType,
  BookmarkRow,
  DatasetCategory,
  DatasetMetadataRow,
  DatasetVerificationStatus,
  EvaluationVerificationStatus,
  ProjectRow,
  PublicationCategory,
  PublicationRow,
  ReportMetricsRow,
  ReportType,
  ReportVisibility,
  ResearchNoteRow,
  ResearchReportRow,
  UserPreferencesRow,
} from "@/types/database";

export const DEMO_WORKSPACE_EVENT = "bioscope-demo-workspace-updated";

export interface DemoWorkspaceState {
  sessionId: string;
  fullName: string;
  organization: string;
  projects: ProjectRow[];
  publications: PublicationRow[];
  datasetMetadata: DatasetMetadataRow[];
  researchNotes: ResearchNoteRow[];
  surveillanceRecords: AggregateSurveillanceRow[];
  reportMetrics: ReportMetricsRow[];
  reports: ResearchReportRow[];
  bookmarks: BookmarkRow[];
  activityLogs: ActivityLogRow[];
  preferences: UserPreferencesRow;
}

function makeDemoId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getDemoStorageKey(sessionId: string): string {
  return `bioscope_demo_workspace_v1:${sessionId}`;
}

export function createInitialDemoWorkspace(
  session: DemoSession,
): DemoWorkspaceState {
  const now = session.createdAt;
  return {
    sessionId: session.sessionId,
    fullName: session.fullName,
    organization: "Nipah Public Health Demo Lab",
    projects: [],
    publications: [],
    datasetMetadata: [],
    researchNotes: [],
    surveillanceRecords: [],
    reportMetrics: [],
    reports: [],
    bookmarks: [],
    activityLogs: [],
    preferences: {
      user_id: session.sessionId,
      theme: "dark",
      reduced_motion: false,
      stereo_view_enabled: false,
      default_export_format: "json",
      email_notifications: false,
      created_at: now,
      updated_at: now,
    },
  };
}

export function readDemoWorkspace(session: DemoSession): DemoWorkspaceState {
  if (typeof window === "undefined") {
    return createInitialDemoWorkspace(session);
  }

  try {
    const raw = window.localStorage.getItem(getDemoStorageKey(session.sessionId));
    if (!raw) {
      return createInitialDemoWorkspace(session);
    }

    const parsed = JSON.parse(raw) as Partial<DemoWorkspaceState>;
    if (parsed.sessionId !== session.sessionId) {
      return createInitialDemoWorkspace(session);
    }

    const fallback = createInitialDemoWorkspace(session);
    return {
      sessionId: session.sessionId,
      fullName:
        typeof parsed.fullName === "string" && parsed.fullName.trim()
          ? parsed.fullName
          : fallback.fullName,
      organization:
        typeof parsed.organization === "string"
          ? parsed.organization
          : fallback.organization,
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      publications: Array.isArray(parsed.publications)
        ? parsed.publications
        : [],
      datasetMetadata: Array.isArray(parsed.datasetMetadata)
        ? parsed.datasetMetadata
        : [],
      researchNotes: Array.isArray(parsed.researchNotes)
        ? parsed.researchNotes
        : [],
      surveillanceRecords: Array.isArray(parsed.surveillanceRecords)
        ? parsed.surveillanceRecords
        : [],
      reportMetrics: Array.isArray(parsed.reportMetrics)
        ? parsed.reportMetrics
        : [],
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      activityLogs: Array.isArray(parsed.activityLogs)
        ? parsed.activityLogs
        : [],
      preferences: parsed.preferences ?? fallback.preferences,
    };
  } catch {
    return createInitialDemoWorkspace(session);
  }
}

export function writeDemoWorkspace(state: DemoWorkspaceState): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    getDemoStorageKey(state.sessionId),
    JSON.stringify(state),
  );
  window.dispatchEvent(new CustomEvent(DEMO_WORKSPACE_EVENT));
}

export function createDemoProjectInStorage(
  session: DemoSession,
  input: CreateProjectInput,
): { workspace: DemoWorkspaceState; project: ProjectRow } {
  const current = readDemoWorkspace(session);
  const now = new Date().toISOString();
  const id = makeDemoId("demo-proj");
  const slug = buildProjectSlug(
    input.title,
    Math.random().toString(36).slice(2, 7),
  );

  const project: ProjectRow = {
    id,
    owner_id: session.sessionId,
    title: input.title,
    slug,
    description: input.description ?? "",
    research_domain: input.researchDomain,
    status: input.status,
    created_at: now,
    updated_at: now,
  };

  const log: ActivityLogRow = {
    id: `demo-log-${Date.now()}`,
    actor_id: session.sessionId,
    action: "demo.project_created",
    resource_type: "projects",
    resource_id: project.id,
    metadata: { title: project.title },
    created_at: now,
  };

  const next: DemoWorkspaceState = {
    ...current,
    projects: [project, ...current.projects],
    activityLogs: [log, ...current.activityLogs].slice(0, 50),
  };
  writeDemoWorkspace(next);
  return { workspace: next, project };
}

export function updateDemoProjectInStorage(
  session: DemoSession,
  input: UpdateProjectInput,
): DemoWorkspaceState {
  const current = readDemoWorkspace(session);
  const now = new Date().toISOString();

  const nextProjects = current.projects.map((project) =>
    project.id === input.projectId
      ? {
          ...project,
          title: input.title,
          description: input.description ?? "",
          research_domain: input.researchDomain,
          status: input.status,
          updated_at: now,
        }
      : project,
  );

  const log: ActivityLogRow = {
    id: `demo-log-${Date.now()}`,
    actor_id: session.sessionId,
    action: "demo.project_updated",
    resource_type: "projects",
    resource_id: input.projectId,
    metadata: { status: input.status },
    created_at: now,
  };

  const next: DemoWorkspaceState = {
    ...current,
    projects: nextProjects,
    activityLogs: [log, ...current.activityLogs].slice(0, 50),
  };
  writeDemoWorkspace(next);
  return next;
}

export function toggleArchiveDemoProjectInStorage(
  session: DemoSession,
  projectId: string,
  nextStatus: ProjectStatusOption,
): DemoWorkspaceState {
  const current = readDemoWorkspace(session);
  const now = new Date().toISOString();

  const nextProjects = current.projects.map((project) =>
    project.id === projectId
      ? { ...project, status: nextStatus, updated_at: now }
      : project,
  );

  const log: ActivityLogRow = {
    id: `demo-log-${Date.now()}`,
    actor_id: session.sessionId,
    action:
      nextStatus === "archived"
        ? "demo.project_archived"
        : "demo.project_restored",
    resource_type: "projects",
    resource_id: projectId,
    metadata: { status: nextStatus },
    created_at: now,
  };

  const next: DemoWorkspaceState = {
    ...current,
    projects: nextProjects,
    activityLogs: [log, ...current.activityLogs].slice(0, 50),
  };
  writeDemoWorkspace(next);
  return next;
}

export function addDemoPublicationInStorage(
  session: DemoSession,
  input: {
    projectId?: string | null;
    title: string;
    sourceOrg: string;
    publicationDate: string;
    sourceUrl: string;
    summary: string;
    category: PublicationCategory;
    lastReviewedDate: string;
  },
): PublicationRow {
  const current = readDemoWorkspace(session);
  const now = new Date().toISOString();
  const row: PublicationRow = {
    id: makeDemoId("demo-pub"),
    owner_id: session.sessionId,
    project_id: input.projectId || null,
    title: input.title,
    source_org: input.sourceOrg,
    publication_date: input.publicationDate || "Unavailable",
    source_url: input.sourceUrl,
    summary: input.summary,
    category: input.category,
    last_reviewed_date: input.lastReviewedDate || "Unavailable",
    created_at: now,
    updated_at: now,
  };

  const next: DemoWorkspaceState = {
    ...current,
    publications: [row, ...current.publications],
    activityLogs: [
      {
        id: `demo-log-${Date.now()}`,
        actor_id: session.sessionId,
        action: "demo.publication_saved",
        resource_type: "publications",
        resource_id: row.id,
        metadata: { title: row.title },
        created_at: now,
      },
      ...current.activityLogs,
    ].slice(0, 50),
  };
  writeDemoWorkspace(next);
  return row;
}

export function deleteDemoPublicationInStorage(
  session: DemoSession,
  publicationId: string,
): void {
  const current = readDemoWorkspace(session);
  writeDemoWorkspace({
    ...current,
    publications: current.publications.filter((p) => p.id !== publicationId),
  });
}

export function addDemoDatasetMetadataInStorage(
  session: DemoSession,
  input: {
    projectId?: string | null;
    datasetName: string;
    publishingOrg: string;
    category: DatasetCategory;
    description: string;
    publicationDate: string;
    version: string;
    citation: string;
    licence: string;
    sourceReference: string;
    verificationStatus: DatasetVerificationStatus;
    lastUpdatedDate: string;
  },
): DatasetMetadataRow {
  const current = readDemoWorkspace(session);
  const now = new Date().toISOString();
  const row: DatasetMetadataRow = {
    id: makeDemoId("demo-ds"),
    owner_id: session.sessionId,
    project_id: input.projectId || null,
    dataset_name: input.datasetName,
    publishing_org: input.publishingOrg,
    category: input.category,
    description: input.description,
    publication_date: input.publicationDate || "Unavailable",
    version: input.version || "Unavailable",
    citation: input.citation,
    licence: input.licence || "Unavailable",
    source_reference: input.sourceReference,
    verification_status: input.verificationStatus,
    last_updated_date: input.lastUpdatedDate || "Unavailable",
    created_at: now,
    updated_at: now,
  };

  writeDemoWorkspace({
    ...current,
    datasetMetadata: [row, ...current.datasetMetadata],
  });
  return row;
}

export function saveDemoResearchNoteInStorage(
  session: DemoSession,
  input: {
    noteId?: string;
    projectId: string;
    title: string;
    content: string;
  },
): ResearchNoteRow {
  const current = readDemoWorkspace(session);
  const now = new Date().toISOString();
  const existing = input.noteId
    ? current.researchNotes.find((n) => n.id === input.noteId)
    : undefined;

  if (existing) {
    const updated: ResearchNoteRow = {
      ...existing,
      title: input.title,
      content: input.content,
      updated_at: now,
    };
    writeDemoWorkspace({
      ...current,
      researchNotes: current.researchNotes.map((n) =>
        n.id === existing.id ? updated : n,
      ),
    });
    return updated;
  }

  const created: ResearchNoteRow = {
    id: makeDemoId("demo-note"),
    project_id: input.projectId,
    author_id: session.sessionId,
    title: input.title,
    content: input.content,
    created_at: now,
    updated_at: now,
  };
  writeDemoWorkspace({
    ...current,
    researchNotes: [created, ...current.researchNotes],
  });
  return created;
}

export function deleteDemoResearchNoteInStorage(
  session: DemoSession,
  noteId: string,
): void {
  const current = readDemoWorkspace(session);
  writeDemoWorkspace({
    ...current,
    researchNotes: current.researchNotes.filter((n) => n.id !== noteId),
  });
}

export function importDemoSurveillanceRowsInStorage(
  session: DemoSession,
  projectId: string,
  rows: ParsedSurveillanceRow[],
): { insertedCount: number; skippedDuplicates: number } {
  const current = readDemoWorkspace(session);
  const now = new Date().toISOString();
  const batchId = `demo-batch-${Date.now()}`;

  const existingKeys = new Set(
    current.surveillanceRecords
      .filter((r) => r.project_id === projectId)
      .map(
        (r) =>
          `${r.reporting_period.toLowerCase()}|${r.country.toLowerCase()}|${r.state_or_region.toLowerCase()}|${r.source_reference.toLowerCase()}`,
      ),
  );

  const newRecords: AggregateSurveillanceRow[] = [];
  let skippedDuplicates = 0;

  for (const row of rows) {
    const key = `${row.reporting_period.toLowerCase()}|${row.country.toLowerCase()}|${row.state_or_region.toLowerCase()}|${row.source_reference.toLowerCase()}`;
    if (existingKeys.has(key)) {
      skippedDuplicates += 1;
      continue;
    }
    existingKeys.add(key);
    newRecords.push({
      id: makeDemoId("demo-surv"),
      project_id: projectId,
      owner_id: session.sessionId,
      reporting_period: row.reporting_period,
      country: row.country,
      state_or_region: row.state_or_region,
      published_case_count: row.published_case_count,
      published_recovery_count: row.published_recovery_count,
      published_death_count: row.published_death_count,
      source_reference: row.source_reference,
      import_batch_id: batchId,
      created_at: now,
    });
  }

  writeDemoWorkspace({
    ...current,
    surveillanceRecords: [...newRecords, ...current.surveillanceRecords],
    activityLogs: [
      {
        id: `demo-log-${Date.now()}`,
        actor_id: session.sessionId,
        action: "demo.surveillance_imported",
        resource_type: "aggregate_surveillance",
        resource_id: projectId,
        metadata: { inserted: newRecords.length },
        created_at: now,
      },
      ...current.activityLogs,
    ].slice(0, 50),
  });

  return { insertedCount: newRecords.length, skippedDuplicates };
}

export function addDemoReportMetricsInStorage(
  session: DemoSession,
  input: {
    projectId?: string | null;
    reportTitle: string;
    auroc: number | null;
    recall: number | null;
    precisionScore: number | null;
    f1Score: number | null;
    reportedBaseline: string;
    evaluationPeriod: string;
    sampleCount: number | null;
    publicationSource: string;
    evaluationMethod?: string;
    evaluationDate?: string;
    trainingPeriod?: string;
    sourceCitation?: string;
    limitations: string;
    verificationStatus: EvaluationVerificationStatus;
  },
): ReportMetricsRow {
  const current = readDemoWorkspace(session);
  const now = new Date().toISOString();
  const row: ReportMetricsRow = {
    id: makeDemoId("demo-eval"),
    project_id: input.projectId || null,
    owner_id: session.sessionId,
    report_title: input.reportTitle,
    auroc: input.auroc,
    recall: input.recall,
    precision_score: input.precisionScore,
    f1_score: input.f1Score,
    reported_baseline: input.reportedBaseline || "Unavailable",
    evaluation_period: input.evaluationPeriod || "Unavailable",
    sample_count: input.sampleCount,
    publication_source: input.publicationSource,
    evaluation_method: input.evaluationMethod || "Unavailable",
    evaluation_date: input.evaluationDate || "Unavailable",
    training_period: input.trainingPeriod || "Unavailable",
    source_citation: input.sourceCitation || input.publicationSource,
    limitations: input.limitations,
    verification_status: input.verificationStatus,
    created_at: now,
    updated_at: now,
  };

  writeDemoWorkspace({
    ...current,
    reportMetrics: [row, ...current.reportMetrics],
  });
  return row;
}

export function createDemoReportInStorage(
  session: DemoSession,
  input: {
    projectId: string;
    title: string;
    summary: string;
    reportType: ReportType;
    visibility: ReportVisibility;
    isExportable: boolean;
    isDraft?: boolean;
  },
): ResearchReportRow {
  const current = readDemoWorkspace(session);
  const now = new Date().toISOString();
  const row: ResearchReportRow = {
    id: makeDemoId("demo-rep"),
    project_id: input.projectId,
    author_id: session.sessionId,
    title: input.title,
    summary: input.summary,
    report_type: input.reportType,
    visibility: input.isDraft ? "private" : input.visibility,
    is_exportable: input.isExportable,
    aggregate_metadata: {
      mode: "demo",
      status: input.isDraft ? "draft" : "published",
    },
    published_at: input.isDraft ? null : now,
    created_at: now,
    updated_at: now,
  };

  writeDemoWorkspace({
    ...current,
    reports: [row, ...current.reports],
    activityLogs: [
      {
        id: `demo-log-${Date.now()}`,
        actor_id: session.sessionId,
        action: input.isDraft ? "demo.report_draft_saved" : "demo.report_generated",
        resource_type: "research_reports",
        resource_id: row.id,
        metadata: { title: row.title },
        created_at: now,
      },
      ...current.activityLogs,
    ].slice(0, 50),
  });
  return row;
}

export function updateDemoReportInStorage(
  session: DemoSession,
  input: {
    reportId: string;
    title: string;
    summary: string;
    reportType: ReportType;
    visibility: ReportVisibility;
    saveMode: "publish" | "draft" | "archive";
  },
): ResearchReportRow | null {
  const current = readDemoWorkspace(session);
  const now = new Date().toISOString();
  let updatedRow: ResearchReportRow | null = null;

  const reports = current.reports.map((r) => {
    if (r.id !== input.reportId) return r;
    const prevMeta =
      typeof r.aggregate_metadata === "object" && r.aggregate_metadata !== null
        ? (r.aggregate_metadata as Record<string, unknown>)
        : {};
    updatedRow = {
      ...r,
      title: input.title,
      summary: input.summary,
      report_type: input.reportType,
      visibility: input.saveMode === "draft" ? "private" : input.visibility,
      aggregate_metadata: {
        ...prevMeta,
        status:
          input.saveMode === "archive"
            ? "archived"
            : input.saveMode === "draft"
              ? "draft"
              : "published",
      },
      published_at:
        input.saveMode === "publish" ? (r.published_at ?? now) : null,
      updated_at: now,
    };
    return updatedRow;
  });

  if (!updatedRow) return null;

  writeDemoWorkspace({
    ...current,
    reports,
    activityLogs: [
      {
        id: `demo-log-${Date.now()}`,
        actor_id: session.sessionId,
        action: `demo.report_${input.saveMode}`,
        resource_type: "research_reports",
        resource_id: input.reportId,
        metadata: { title: input.title },
        created_at: now,
      },
      ...current.activityLogs,
    ].slice(0, 50),
  });
  return updatedRow;
}

export function toggleDemoBookmarkInStorage(
  session: DemoSession,
  input: {
    resourceType: BookmarkResourceType;
    resourceKey: string;
    title: string;
    sourceOrg: string;
    sourceUrl: string;
  },
): boolean {
  const current = readDemoWorkspace(session);
  const exists = current.bookmarks.some(
    (b) =>
      b.resource_type === input.resourceType &&
      b.resource_key === input.resourceKey,
  );

  if (exists) {
    writeDemoWorkspace({
      ...current,
      bookmarks: current.bookmarks.filter(
        (b) =>
          !(
            b.resource_type === input.resourceType &&
            b.resource_key === input.resourceKey
          ),
      ),
    });
    return false;
  }

  const bookmark: BookmarkRow = {
    id: makeDemoId("demo-bm"),
    user_id: session.sessionId,
    resource_type: input.resourceType,
    resource_key: input.resourceKey,
    title: input.title,
    source_org: input.sourceOrg,
    source_url: input.sourceUrl,
    created_at: new Date().toISOString(),
  };

  writeDemoWorkspace({
    ...current,
    bookmarks: [bookmark, ...current.bookmarks],
  });
  return true;
}

export function updateDemoProfileInStorage(
  session: DemoSession,
  fullName: string,
  organization: string,
): DemoWorkspaceState {
  const current = readDemoWorkspace(session);
  const next: DemoWorkspaceState = {
    ...current,
    fullName,
    organization,
  };
  writeDemoWorkspace(next);
  return next;
}

export function updateDemoPreferencesInStorage(
  session: DemoSession,
  updates: Pick<
    UserPreferencesRow,
    | "theme"
    | "reduced_motion"
    | "stereo_view_enabled"
    | "default_export_format"
    | "email_notifications"
  >,
): DemoWorkspaceState {
  const current = readDemoWorkspace(session);
  const next: DemoWorkspaceState = {
    ...current,
    preferences: {
      ...current.preferences,
      ...updates,
      updated_at: new Date().toISOString(),
    },
  };
  writeDemoWorkspace(next);
  return next;
}

export function clearDemoWorkspaceData(session: DemoSession): DemoWorkspaceState {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(getDemoStorageKey(session.sessionId));
    void clearDemoUploadsFromIndexedDb(session).catch(() => undefined);
  }
  const resetState = createInitialDemoWorkspace(session);
  writeDemoWorkspace(resetState);
  return resetState;
}
