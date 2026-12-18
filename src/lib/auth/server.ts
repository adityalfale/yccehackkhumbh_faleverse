import type { User } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ActivityLogRow,
  ProfileRow,
  ProjectRow,
  ResearchReportRow,
  UserPreferencesRow,
} from "@/types/database";

export interface AuthenticatedContext {
  configured: boolean;
  user: User | null;
  profile: ProfileRow | null;
  preferences: UserPreferencesRow | null;
  schemaError: string | null;
}

export interface DashboardWorkspaceData {
  projects: ProjectRow[];
  reports: ResearchReportRow[];
  managedUsers: ProfileRow[];
  activityLogs: ActivityLogRow[];
  queryErrors: string[];
}

/**
 * Reads the current Supabase-authenticated user, profile, and preferences on the server.
 */
export async function getAuthenticatedContext(): Promise<AuthenticatedContext> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      configured: false,
      user: null,
      profile: null,
      preferences: null,
      schemaError: null,
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      configured: true,
      user: null,
      profile: null,
      preferences: null,
      schemaError: null,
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
  };
}

/**
 * Enforces an authenticated session on the server, redirecting unauthenticated callers to /login.
 */
export async function requireAuthenticatedContext(
  redirectTo = "/dashboard",
): Promise<AuthenticatedContext & { user: User }> {
  const context = await getAuthenticatedContext();

  if (!context.configured) {
    redirect(`/login?reason=unconfigured&redirectTo=${encodeURIComponent(redirectTo)}`);
  }

  if (!context.user) {
    redirect(`/login?redirectTo=${encodeURIComponent(redirectTo)}`);
  }

  return {
    ...context,
    user: context.user,
  };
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
      .limit(20),
    supabase
      .from("research_reports")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(20),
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
