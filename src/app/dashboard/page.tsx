import {
  Activity,
  AlertTriangle,
  FileText,
  FolderGit2,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { BioScopeHeader } from "@/components/layout/bioscope-header";
import { PageLoading } from "@/components/layout/page-loading";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AdminUserManagement } from "@/components/workspace/admin-user-management";
import { getPermissionsForRole, hasPermission } from "@/lib/auth/rbac";
import {
  getDashboardWorkspaceData,
  requireAuthenticatedContext,
} from "@/lib/auth/server";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/types/auth";

async function DashboardContent() {
  const { user, profile, schemaError } =
    await requireAuthenticatedContext("/dashboard");
  const workspace = await getDashboardWorkspaceData(profile);
  const role = profile?.role ?? null;
  const permissions = role ? getPermissionsForRole(role) : [];

  return (
    <div className="flex min-h-screen flex-col">
      <BioScopeHeader
        authenticated
        userEmail={user.email ?? null}
        role={role}
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-cyan-400/15 pb-6 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
                {profile?.full_name || user.email || "BioScope Workspace"}
              </h1>
              {role ? (
                <Badge variant="teal">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  {ROLE_LABELS[role]}
                </Badge>
              ) : null}
              {profile && !profile.is_active ? (
                <Badge variant="destructive">Account Suspended</Badge>
              ) : null}
            </div>
            <p className="font-mono text-xs text-slate-400">
              {user.email}
              {profile?.organization ? ` • ${profile.organization}` : ""}
            </p>
          </div>

          <Link
            href="/profile"
            className="inline-flex h-9 items-center justify-center rounded-lg border border-cyan-400/30 bg-[#0b172c] px-4 text-xs font-medium text-slate-100 transition-colors hover:bg-cyan-400/10 sm:text-sm"
          >
            Edit Profile &amp; Preferences
          </Link>
        </div>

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
                Database schema synchronization notice
              </p>
              {!profile ? (
                <p>
                  No profile row was found for this authenticated user yet. Ensure{" "}
                  <code className="font-mono">
                    supabase/migrations/202612180001_initial_bioscope_schema.sql
                  </code>{" "}
                  has been applied to your Supabase project.
                </p>
              ) : null}
              {schemaError ? <p>{schemaError}</p> : null}
              {workspace.queryErrors.map((err) => (
                <p key={err}>{err}</p>
              ))}
            </div>
          </div>
        ) : null}

        <section className="grid gap-4 md:grid-cols-3">
          <Card className="border-cyan-400/15">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm text-slate-200">
                <ShieldCheck className="size-4 text-cyan-300" aria-hidden="true" />
                Active Role &amp; Scope
              </CardTitle>
              <CardDescription>
                {role ? ROLE_DESCRIPTIONS[role] : "Role profile pending"}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-1.5">
              {permissions.length > 0 ? (
                permissions.map((perm) => (
                  <Badge key={perm} variant="slate" className="font-mono text-[10px]">
                    {perm}
                  </Badge>
                ))
              ) : (
                <p className="text-xs text-slate-400">
                  No active permissions resolved.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="border-cyan-400/15">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm text-slate-200">
                <FolderGit2 className="size-4 text-teal-300" aria-hidden="true" />
                Accessible Projects
              </CardTitle>
              <CardDescription>
                Owned or shared research projects under your account.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="font-mono text-2xl font-semibold text-slate-50">
                {workspace.projects.length}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {hasPermission(role, "projects:create")
                  ? "Project creation enabled for your role."
                  : "Read-only access when invited to a project."}
              </p>
            </CardContent>
          </Card>

          <Card className="border-cyan-400/15">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm text-slate-200">
                <FileText className="size-4 text-cyan-300" aria-hidden="true" />
                Authorized Aggregate Reports
              </CardTitle>
              <CardDescription>
                Non-patient aggregate reports visible to your role.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="font-mono text-2xl font-semibold text-slate-50">
                {workspace.reports.length}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Enforced via PostgreSQL Row Level Security.
              </p>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Card className="border-cyan-400/15">
            <CardHeader>
              <CardTitle className="text-base">Research Projects</CardTitle>
              <CardDescription>
                Projects owned by you or shared with your account.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {workspace.projects.length === 0 ? (
                <div className="rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-6 text-center">
                  <p className="text-sm font-medium text-slate-200">
                    No research projects yet
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Project creation and aggregate report authoring workflows
                    will populate this list as you create projects.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {workspace.projects.map((project) => (
                    <li
                      key={project.id}
                      className="rounded-xl border border-cyan-400/15 bg-[#081224]/70 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-slate-100">
                          {project.title}
                        </p>
                        <Badge variant="cyan">{project.status}</Badge>
                      </div>
                      {project.description ? (
                        <p className="mt-1 text-xs text-slate-400">
                          {project.description}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="border-cyan-400/15">
            <CardHeader>
              <CardTitle className="text-base">
                Authorized Aggregate Reports
              </CardTitle>
              <CardDescription>
                Reports permitted for viewing under your role and memberships.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {workspace.reports.length === 0 ? (
                <div className="rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-6 text-center">
                  <p className="text-sm font-medium text-slate-200">
                    No authorized reports yet
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Only aggregate, non-patient reports explicitly authorized for
                    your account or role appear here.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {workspace.reports.map((report) => (
                    <li
                      key={report.id}
                      className="rounded-xl border border-cyan-400/15 bg-[#081224]/70 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-slate-100">
                          {report.title}
                        </p>
                        <Badge variant="teal">{report.visibility}</Badge>
                      </div>
                      {report.summary ? (
                        <p className="mt-1 text-xs text-slate-400">
                          {report.summary}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </section>

        {profile?.is_active && hasPermission(role, "users:manage") ? (
          <section className="space-y-6">
            <Card className="border-cyan-400/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <UserCog className="size-4 text-cyan-300" aria-hidden="true" />
                  Administrator: User &amp; Role Management
                </CardTitle>
                <CardDescription>
                  Assign Researcher, Public Health Analyst, or Administrator roles
                  and control account activation. Enforced by server &amp; RLS.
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
                  Administrator: System Activity Logs
                </CardTitle>
                <CardDescription>
                  Recent authentication and permission audit events.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {workspace.activityLogs.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-6 text-center text-xs text-slate-400">
                    No activity logs recorded yet.
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {workspace.activityLogs.map((log) => (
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
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-col">
          <BioScopeHeader />
          <PageLoading label="Verifying BioScope session..." />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
