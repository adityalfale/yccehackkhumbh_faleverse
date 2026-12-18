import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  FileText,
  FolderGit2,
  FolderPlus,
  Settings,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PageLoading } from "@/components/layout/page-loading";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ActivityChart } from "@/components/workspace/activity-chart";
import { AdminUserManagement } from "@/components/workspace/admin-user-management";
import { DemoDashboardView } from "@/components/workspace/demo-dashboard-view";
import { hasPermission } from "@/lib/auth/rbac";
import {
  getDashboardWorkspaceData,
  requireAuthenticatedContext,
} from "@/lib/auth/server";
import {
  buildActivitySeries,
  buildActivityTimeline,
  computeDashboardMetrics,
} from "@/lib/workspace/analytics";
import { RESEARCH_DOMAIN_LABELS } from "@/lib/workspace/validation";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/types/auth";

function formatDisplayTimestamp(isoString: string | null): string {
  if (!isoString) {
    return "No activity yet";
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "No activity yet";
  }
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

async function DashboardContent() {
  const context = await requireAuthenticatedContext("/dashboard");
  if (context.isDemoMode && context.demoSession) {
    return <DemoDashboardView demoSession={context.demoSession} />;
  }
  if (!context.user) {
    return null;
  }

  const { user, profile, preferences, schemaError } = context;
  const workspace = await getDashboardWorkspaceData(profile);
  const role = profile?.role ?? null;
  const canCreateProject = hasPermission(role, "projects:create");
  const canManageUsers =
    Boolean(profile?.is_active) && hasPermission(role, "users:manage");

  const metrics = computeDashboardMetrics(
    workspace.projects,
    workspace.reports,
    workspace.activityLogs,
  );
  const chartSeries = buildActivitySeries(
    workspace.projects,
    workspace.reports,
  );
  const timeline = buildActivityTimeline(
    workspace.projects,
    workspace.reports,
    workspace.activityLogs,
    8,
  );

  const displayName =
    profile?.full_name?.trim() || user.email || "BioScope Member";

  return (
    <DashboardShell
      pageTitle="Overview"
      pageSubtitle={`Signed in as ${displayName}`}
      userEmail={user.email ?? ""}
      userName={profile?.full_name ?? null}
      role={role}
      reducedMotion={preferences?.reduced_motion ?? false}
    >
      {/* Welcome Banner + Quick Actions */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-cyan-400/20 bg-gradient-to-r from-[#0c1a33]/95 via-[#0a162c]/95 to-[#081326]/95 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight text-slate-50 sm:text-2xl">
              Welcome back, {displayName}
            </h2>
            {role ? (
              <Badge variant="teal">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                {ROLE_LABELS[role]}
              </Badge>
            ) : null}
          </div>
          <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
            {role ? ROLE_DESCRIPTIONS[role] : "Workspace role profile pending."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canCreateProject ? (
            <Link
              href="/workspace?new=1"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-cyan-400 px-3.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300"
            >
              <FolderPlus className="size-3.5" aria-hidden="true" />
              New Project
            </Link>
          ) : null}
          <Link
            href="/workspace"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-[#081224] px-3.5 text-xs font-medium text-slate-100 hover:bg-cyan-400/10"
          >
            Workspace
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/settings"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-cyan-400/20 bg-[#081224] px-3.5 text-xs font-medium text-slate-200 hover:bg-cyan-400/10"
          >
            <Settings className="size-3.5" aria-hidden="true" />
            Settings
          </Link>
        </div>
      </section>

      {!profile || schemaError || workspace.queryErrors.length > 0 ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100"
        >
          <AlertTriangle
            className="mt-0.5 size-4 shrink-0 text-amber-300"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-semibold text-amber-200">
              Database synchronization notice
            </p>
            {!profile ? (
              <p>
                No profile row was found for this authenticated user yet. Ensure{" "}
                <code className="font-mono">
                  supabase/migrations/202612180001_initial_bioscope_schema.sql
                </code>{" "}
                is applied.
              </p>
            ) : null}
            {schemaError ? <p>{schemaError}</p> : null}
            {workspace.queryErrors.map((err) => (
              <p key={err}>{err}</p>
            ))}
          </div>
        </div>
      ) : null}

      {/* Real Database KPI Cards */}
      <section
        aria-label="Workspace summary metrics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <Card className="border-cyan-400/15">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-xs font-medium text-slate-300">
              <span>Accessible Projects</span>
              <FolderGit2 className="size-4 text-cyan-300" aria-hidden="true" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-semibold text-slate-50">
              {metrics.totalProjects}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Owned or shared via project membership
            </p>
          </CardContent>
        </Card>

        <Card className="border-cyan-400/15">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-xs font-medium text-slate-300">
              <span>Accessible Reports</span>
              <FileText className="size-4 text-teal-300" aria-hidden="true" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-semibold text-slate-50">
              {metrics.totalReports}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Authorised aggregate summaries
            </p>
          </CardContent>
        </Card>

        <Card className="border-cyan-400/15">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-xs font-medium text-slate-300">
              <span>Updated Last 7 Days</span>
              <Activity className="size-4 text-cyan-300" aria-hidden="true" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-semibold text-slate-50">
              {metrics.recentlyUpdatedProjectsCount}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Projects modified in the past 7 days
            </p>
          </CardContent>
        </Card>

        <Card className="border-cyan-400/15">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-xs font-medium text-slate-300">
              <span>Last Activity</span>
              <Clock className="size-4 text-teal-300" aria-hidden="true" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-sm font-semibold text-slate-50">
              {formatDisplayTimestamp(metrics.lastActivityAt)}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Latest timestamp from database records
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Chart + Recent Activity Timeline */}
      <section className="grid gap-6 lg:grid-cols-12">
        <Card className="border-cyan-400/15 lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base">Report &amp; Project Activity</CardTitle>
            <CardDescription>
              Daily distribution derived strictly from live database timestamps.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ActivityChart
              data={chartSeries}
              canCreateProject={canCreateProject}
            />
          </CardContent>
        </Card>

        <Card className="border-cyan-400/15 lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Recent Activity Timeline</CardTitle>
              <CardDescription>Latest authorized workspace events</CardDescription>
            </div>
            <Link
              href="/history"
              className="text-xs font-medium text-cyan-300 hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {timeline.length === 0 ? (
              <div className="rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-6 text-center">
                <p className="text-sm font-medium text-slate-200">
                  No recent activity
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Project creations, updates, and authorized reports will appear
                  here chronologically.
                </p>
              </div>
            ) : (
              <ol className="space-y-2.5">
                {timeline.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-cyan-400/10 bg-[#081224]/70 px-3.5 py-2.5"
                  >
                    <div className="min-w-0 space-y-0.5">
                      {item.href ? (
                        <Link
                          href={item.href}
                          className="block truncate text-xs font-medium text-slate-100 hover:text-cyan-300"
                        >
                          {item.title}
                        </Link>
                      ) : (
                        <p className="truncate font-mono text-xs text-slate-100">
                          {item.title}
                        </p>
                      )}
                      <p className="truncate text-[11px] text-slate-400">
                        {item.subtitle}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-slate-400">
                      {formatDisplayTimestamp(item.timestamp)}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Recent Projects Table */}
      <Card className="border-cyan-400/15">
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">Recent Projects</CardTitle>
            <CardDescription>
              Recently updated projects visible to your role.
            </CardDescription>
          </div>
          <Link
            href="/workspace"
            className="text-xs font-medium text-cyan-300 hover:underline"
          >
            Manage in Research Workspace &rarr;
          </Link>
        </CardHeader>
        <CardContent>
          {workspace.projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-8 text-center">
              <p className="text-sm font-medium text-slate-200">
                No research projects yet
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-400">
                {canCreateProject
                  ? "Create your first research project in the workspace to begin organizing studies."
                  : "Projects explicitly shared with your account will appear in this table."}
              </p>
              {canCreateProject ? (
                <Link
                  href="/workspace?new=1"
                  className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-cyan-400 px-4 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
                >
                  <FolderPlus className="size-3.5" aria-hidden="true" />
                  Create Project
                </Link>
              ) : null}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead>
                  <tr className="border-b border-cyan-400/15 text-slate-400">
                    <th className="pb-2.5 font-medium">Project</th>
                    <th className="pb-2.5 font-medium">Domain</th>
                    <th className="pb-2.5 font-medium">Status</th>
                    <th className="pb-2.5 font-medium">Updated</th>
                    <th className="pb-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cyan-400/10">
                  {workspace.projects.slice(0, 6).map((project) => (
                    <tr key={project.id} className="hover:bg-[#0b172c]/70">
                      <td className="py-3 pr-3">
                        <p className="font-medium text-slate-100">
                          {project.title}
                        </p>
                        <p className="font-mono text-[11px] text-slate-400">
                          {project.slug}
                        </p>
                      </td>
                      <td className="py-3 pr-3 text-slate-300">
                        {RESEARCH_DOMAIN_LABELS[project.research_domain]}
                      </td>
                      <td className="py-3 pr-3">
                        <Badge
                          variant={
                            project.status === "active"
                              ? "teal"
                              : project.status === "archived"
                                ? "slate"
                                : "amber"
                          }
                        >
                          {project.status}
                        </Badge>
                      </td>
                      <td className="py-3 pr-3 font-mono text-[11px] text-slate-400">
                        {formatDisplayTimestamp(project.updated_at)}
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          href={`/projects/${project.id}`}
                          className="font-medium text-cyan-300 hover:underline"
                        >
                          Inspect
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Administrator Controls */}
      {canManageUsers ? (
        <section className="space-y-6">
          <Card className="border-cyan-400/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <UserCog className="size-4 text-cyan-300" aria-hidden="true" />
                Administrator: User &amp; Role Management
              </CardTitle>
              <CardDescription>
                Manage authorized user roles and activation states. Enforced by
                server actions and PostgreSQL RLS.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AdminUserManagement
                users={workspace.managedUsers}
                currentUserId={user.id}
              />
            </CardContent>
          </Card>

          <Card className="border-cyan-400/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="size-4 text-teal-300" aria-hidden="true" />
                Administrator: Authorised Activity Logs
              </CardTitle>
              <CardDescription>
                Immutable security and workspace audit events.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {workspace.activityLogs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-6 text-center text-xs text-slate-400">
                  No activity logs recorded yet.
                </div>
              ) : (
                <ul className="space-y-2">
                  {workspace.activityLogs.slice(0, 10).map((log) => (
                    <li
                      key={log.id}
                      className="flex flex-col justify-between gap-1 rounded-xl border border-cyan-400/10 bg-[#081224]/70 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="cyan" className="font-mono text-[10px]">
                          {log.action}
                        </Badge>
                        <span className="font-mono text-slate-300">
                          {log.resource_type}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">
                        {new Date(log.created_at).toISOString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </section>
      ) : null}
    </DashboardShell>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading BioScope dashboard..." />}>
      <DashboardContent />
    </Suspense>
  );
}
