import { Activity, Clock, FolderGit2 } from "lucide-react";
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
import { DemoHistoryView } from "@/components/workspace/demo-history-view";
import { hasPermission } from "@/lib/auth/rbac";
import {
  getDashboardWorkspaceData,
  requireAuthenticatedContext,
} from "@/lib/auth/server";
import { buildActivityTimeline } from "@/lib/workspace/analytics";

async function HistoryContent() {
  const context = await requireAuthenticatedContext("/history");
  if (context.isDemoMode && context.demoSession) {
    return <DemoHistoryView demoSession={context.demoSession} />;
  }
  if (!context.user) {
    return null;
  }

  const { user, profile, preferences } = context;
  const workspace = await getDashboardWorkspaceData(profile);
  const role = profile?.role ?? null;
  const timeline = buildActivityTimeline(
    workspace.projects,
    workspace.reports,
    workspace.activityLogs,
    30,
    workspace.publications,
  );
  const canViewAuditLogs = hasPermission(role, "audit_logs:view");

  return (
    <DashboardShell
      pageTitle="Research History"
      pageSubtitle="Chronological timeline of accessible projects, reports, and authorized audit events"
      userEmail={user.email ?? ""}
      userName={profile?.full_name ?? null}
      role={role}
      reducedMotion={preferences?.reduced_motion ?? false}
    >
      <Card className="border-cyan-400/15">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="size-4 text-cyan-300" aria-hidden="true" />
            Chronological Activity ({timeline.length})
          </CardTitle>
          <CardDescription>
            {canViewAuditLogs
              ? "Includes projects, reports, and system-wide activity_logs visible to Administrators."
              : "Derived strictly from accessible projects and reports under your account."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {timeline.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-8 text-center">
              <FolderGit2 className="mb-2 size-6 text-cyan-300/80" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-200">
                No research history recorded yet
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-400">
                Create or update a project in the Research Workspace to start
                building a verifiable timeline.
              </p>
              <Link
                href="/workspace"
                className="mt-4 inline-flex h-9 items-center rounded-lg bg-cyan-400 px-4 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
              >
                Open Research Workspace
              </Link>
            </div>
          ) : (
            <ol className="space-y-2.5">
              {timeline.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-cyan-400/15 bg-[#081224]/75 px-4 py-3 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          item.kind === "project"
                            ? "cyan"
                            : item.kind === "report"
                              ? "teal"
                              : "slate"
                        }
                        className="text-[10px]"
                      >
                        {item.kind}
                      </Badge>
                      {item.href ? (
                        <Link
                          href={item.href}
                          className="truncate text-sm font-medium text-slate-100 hover:text-cyan-300"
                        >
                          {item.title}
                        </Link>
                      ) : (
                        <span className="truncate font-mono text-xs text-slate-100">
                          {item.title}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400">{item.subtitle}</p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-slate-400">
                    {new Date(item.timestamp).toISOString()}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>

      {!canViewAuditLogs ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-cyan-400/15 bg-[#081224]/70 p-4 text-xs text-slate-300">
          <Activity className="mt-0.5 size-4 shrink-0 text-cyan-300" aria-hidden="true" />
          <p>
            System-wide security audit logs (<code className="font-mono">activity_logs</code>)
            are restricted by PostgreSQL Row Level Security to active
            Administrators.
          </p>
        </div>
      ) : null}
    </DashboardShell>
  );
}

export default function HistoryPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading research history..." />}>
      <HistoryContent />
    </Suspense>
  );
}
