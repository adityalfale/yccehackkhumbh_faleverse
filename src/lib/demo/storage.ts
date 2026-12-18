import type { DemoSession } from "@/lib/demo/session";
import {
  buildProjectSlug,
  type CreateProjectInput,
  type ProjectStatusOption,
  type UpdateProjectInput,
} from "@/lib/workspace/validation";
import type {
  ActivityLogRow,
  ProjectRow,
  UserPreferencesRow,
} from "@/types/database";

export const DEMO_WORKSPACE_EVENT = "bioscope-demo-workspace-updated";

export interface DemoWorkspaceState {
  sessionId: string;
  fullName: string;
  organization: string;
  projects: ProjectRow[];
  activityLogs: ActivityLogRow[];
  preferences: UserPreferencesRow;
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
    organization: "Hackathon Demo Workspace",
    projects: [],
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
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `demo-proj-${Date.now()}`;
  const slug = buildProjectSlug(input.title, Math.random().toString(36).slice(2, 7));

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
  }
  const resetState = createInitialDemoWorkspace(session);
  writeDemoWorkspace(resetState);
  return resetState;
}
