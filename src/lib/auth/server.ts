import type { User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hasPermission } from "@/lib/auth/rbac";
import {
  DEMO_SESSION_COOKIE,
  parseDemoSessionCookie,
  type DemoSession,
} from "@/lib/demo/session";
import { isDemoModeEnabled } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ActivityLogRow,
  ProfileRow,
  ProjectMemberRow,
  ProjectRow,
  ResearchReportRow,
  UserPreferencesRow,
} from "@/types/database";

const uuidSchema = z.string().uuid();

export interface AuthenticatedContext {
  configured: boolean;
  user: User | null;
  profile: ProfileRow | null;
  preferences: UserPreferencesRow | null;
  schemaError: string | null;
  isDemoMode: boolean;
  demoSession: DemoSession | null;
}

export interface DashboardWorkspaceData {
  projects: ProjectRow[];
  reports: ResearchReportRow[];
  managedUsers: ProfileRow[];
  activityLogs: ActivityLogRow[];
  queryErrors: string[];
}

async function readDemoSessionFromCookies(): Promise<DemoSession | null> {
  if (!isDemoModeEnabled()) {
    return null;
  }

  const cookieStore = await cookies();
  return parseDemoSessionCookie(cookieStore.get(DEMO_SESSION_COOKIE)?.value);
}

/**
 * Reads the current Supabase-authenticated user or an isolated Demo Mode session on the server.
 * Real Supabase sessions always take precedence and never mix with demo state.
 */
export async function getAuthenticatedContext(): Promise<AuthenticatedContext> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    const demoSession = await readDemoSessionFromCookies();
    return {
      configured: false,
      user: null,
      profile: null,
      preferences: null,
      schemaError: null,
      isDemoMode: Boolean(demoSession),
      demoSession,
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    const demoSession = await readDemoSessionFromCookies();
    return {
      configured: true,
      user: null,
      profile: null,
      preferences: null,
      schemaError: null,
      isDemoMode: Boolean(demoSession),
      demoSession,
    };
  }

  const [{ data: profile, error: profileError }, { data: preferences }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase
        .from("user_preferences")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

  return {
    configured: true,
    user,
    profile: profile ?? null,
    preferences: preferences ?? null,
    schemaError: profileError ? profileError.message : null,
    isDemoMode: false,
    demoSession: null,
  };
}

/**
 * Enforces an authenticated Supabase session or an isolated Demo Mode session on the server.
 */
export async function requireAuthenticatedContext(
  redirectTo = "/dashboard",
): Promise<AuthenticatedContext> {
  const context = await getAuthenticatedContext();

  if (context.user || (context.isDemoMode && context.demoSession)) {
    return context;
  }

  if (!context.configured) {
    redirect(`/login?reason=unconfigured&redirectTo=${encodeURIComponent(redirectTo)}`);
  }

  redirect(`/login?redirectTo=${encodeURIComponent(redirectTo)}`);
}

/**
 * Fetches real role-scoped workspace rows for the authenticated user without fabricating data.
 */
export async function getDashboardWorkspaceData(
  profile: ProfileRow | null,
): Promise<DashboardWorkspaceData> {
  const supabase = await createSupabaseServerClient();
  if (!supabase || !profile || !profile.is_active) {
    return {
      projects: [],
      reports: [],
      managedUsers: [],
      activityLogs: [],
      queryErrors: [],
    };
  }

  const queryErrors: string[] = [];

  const [projectsResult, reportsResult] = await Promise.all([
    supabase
      .from("projects")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(50),
    supabase
      .from("research_reports")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(50),
  ]);

  if (projectsResult.error) {
    queryErrors.push(`Projects query: ${projectsResult.error.message}`);
  }
  if (reportsResult.error) {
    queryErrors.push(`Reports query: ${reportsResult.error.message}`);
  }

  let managedUsers: ProfileRow[] = [];
  let activityLogs: ActivityLogRow[] = [];

  if (hasPermission(profile.role, "users:manage")) {
    const usersResult = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (usersResult.error) {
      queryErrors.push(`Users query: ${usersResult.error.message}`);
    } else {
      managedUsers = usersResult.data ?? [];
    }
  }

  if (hasPermission(profile.role, "audit_logs:view")) {
    const logsResult = await supabase
      .from("activity_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(25);

    if (logsResult.error) {
      queryErrors.push(`Activity logs query: ${logsResult.error.message}`);
    } else {
      activityLogs = logsResult.data ?? [];
    }
  }

  return {
    projects: projectsResult.data ?? [],
    reports: reportsResult.data ?? [],
    managedUsers,
    activityLogs,
    queryErrors,
  };
}

export interface ProjectDetailsData {
  project: ProjectRow | null;
  members: ProjectMemberRow[];
  reports: ResearchReportRow[];
  queryError: string | null;
}

/**
 * Fetches an individual project with its authorized members and reports via RLS.
 */
export async function getProjectDetailsData(
  projectId: string,
  profile: ProfileRow | null,
): Promise<ProjectDetailsData> {
  if (!uuidSchema.safeParse(projectId).success) {
    return {
      project: null,
      members: [],
      reports: [],
      queryError: null,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase || !profile || !profile.is_active) {
    return {
      project: null,
      members: [],
      reports: [],
      queryError: null,
    };
  }

  const [projectRes, membersRes, reportsRes] = await Promise.all([
    supabase.from("projects").select("*").eq("id", projectId).maybeSingle(),
    supabase
      .from("project_members")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true }),
    supabase
      .from("research_reports")
      .select("*")
      .eq("project_id", projectId)
      .order("updated_at", { ascending: false }),
  ]);

  const errors = [
    projectRes.error?.message,
    membersRes.error?.message,
    reportsRes.error?.message,
  ].filter(Boolean);

  return {
    project: projectRes.data ?? null,
    members: membersRes.data ?? [],
    reports: reportsRes.data ?? [],
    queryError: errors.length > 0 ? errors.join(" | ") : null,
  };
}
