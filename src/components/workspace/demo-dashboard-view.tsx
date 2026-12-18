"use client";

import {
  Activity,
  ArrowRight,
  Clock,
  FileText,
  FlaskConical,
  FolderGit2,
  FolderPlus,
  Settings,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ActivityChart } from "@/components/workspace/activity-chart";
import { useDemoWorkspace } from "@/hooks/use-demo-workspace";
import { hasPermission } from "@/lib/auth/rbac";
import type { DemoSession } from "@/lib/demo/session";
import { clearDemoWorkspaceData } from "@/lib/demo/storage";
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

export function DemoDashboardView({ demoSession }: { demoSession: DemoSession }) {
  const { workspace } = useDemoWorkspace(demoSession);
  const [clearedNotice, setClearedNotice] = useState(false);

  const projects = workspace?.projects ?? [];
  const activityLogs = workspace?.activityLogs ?? [];
  const displayName = workspace?.fullName || demoSession.fullName;
  const role = demoSession.role;
  const canCreateProject = hasPermission(role, "projects:create");

  const metrics = computeDashboardMetrics(projects, [], activityLogs);
  const chartSeries = buildActivitySeries(projects, []);
  const timeline = buildActivityTimeline(projects, [], activityLogs, 8);

  function handleClearDemo() {
    clearDemoWorkspaceData(demoSession);
    setClearedNotice(true);
    setTimeout(() => setClearedNotice(false), 3000);
  }

  return (
    <DashboardShell
      pageTitle="Overview"
      pageSubtitle={`Demo session • ${displayName}`}
      userEmail={demoSession.email}
      userName={displayName}
      role={role}
      reducedMotion={workspace?.preferences.reduced_motion ?? false}
      isDemoMode
      demoSession={demoSession}
    >
      {/* Welcome Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-teal-400/25 bg-gradient-to-r from-[#0c1a33]/95 via-[#0a162c]/95 to-[#081326]/95 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight text-slate-50 sm:text-2xl">
              Welcome, {displayName}
            </h2>
            <Badge variant="teal">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              {ROLE_LABELS[role]}
            </Badge>
            <Badge variant="amber">
              <FlaskConical className="size-3" aria-hidden="true" />
              Demo Mode
            </Badge>
          </div>
          <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
            {ROLE_DESCRIPTIONS[role]}
          </p>
          <p className="font-mono text-[11px] text-slate-400">
            Display email (unverified): {demoSession.email} • Session:{" "}
            {demoSession.sessionId}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClearDemo}
            className="border-amber-400/30 text-amber-200 hover:bg-amber-500/10"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            {clearedNotice ? "Demo data cleared" : "Clear demo data"}
          </Button>
        </div>
      </section>

      {/* Metrics */}
      <section
        aria-label="Demo workspace summary metrics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <Card className="border-cyan-400/15">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-xs font-medium text-slate-300">
              <span>Demo Projects</span>
              <FolderGit2 className="size-4 text-cyan-300" aria-hidden="true" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-semibold text-slate-50">
              {metrics.totalProjects}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Stored locally in browser storage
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
              Isolated from live Supabase accounts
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
              Demo projects updated recently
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
              Updated as you edit demo data
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Chart + Timeline */}
      <section className="grid gap-6 lg:grid-cols-12">
        <Card className="border-cyan-400/15 lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base">Report &amp; Project Activity</CardTitle>
            <CardDescription>
              Computed strictly from your browser-stored demo records.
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
              <CardDescription>Demo session local history</CardDescription>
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
                  No demo activity yet
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Create or edit a demo project in the Research Workspace to
                  populate this timeline.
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
            <CardTitle className="text-base">Recent Demo Projects</CardTitle>
            <CardDescription>
              Persisted across page refreshes in localStorage for this demo
              session.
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
          {projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-8 text-center">
              <p className="text-sm font-medium text-slate-200">
                No demo projects created yet
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-400">
                {canCreateProject
                  ? "Create your first demo research project to test workspace persistence across refreshes."
                  : "Demo Public Health Analyst mode is read-only for project creation."}
              </p>
              {canCreateProject ? (
                <Link
                  href="/workspace?new=1"
                  className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-cyan-400 px-4 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
                >
                  <FolderPlus className="size-3.5" aria-hidden="true" />
                  Create Demo Project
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
                  {projects.slice(0, 6).map((project) => (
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
    </DashboardShell>
  );
}
