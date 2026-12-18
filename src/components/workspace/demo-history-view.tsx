"use client";

import { Clock, FolderGit2 } from "lucide-react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useDemoWorkspace } from "@/hooks/use-demo-workspace";
import type { DemoSession } from "@/lib/demo/session";
import { buildActivityTimeline } from "@/lib/workspace/analytics";

export function DemoHistoryView({ demoSession }: { demoSession: DemoSession }) {
  const { workspace } = useDemoWorkspace(demoSession);
  const displayName = workspace?.fullName || demoSession.fullName;
  const projects = workspace?.projects ?? [];
  const publications = workspace?.publications ?? [];
  const reports = workspace?.reports ?? [];
  const activityLogs = workspace?.activityLogs ?? [];
  const timeline = buildActivityTimeline(
    projects,
    reports,
    activityLogs,
    30,
    publications,
  );

  return (
    <DashboardShell
      pageTitle="Research History"
      pageSubtitle="Demo Mode • Chronological local demo activity"
      userEmail={demoSession.email}
      userName={displayName}
      role={demoSession.role}
      reducedMotion={workspace?.preferences.reduced_motion ?? false}
      isDemoMode
      demoSession={demoSession}
    >
      <Card className="border-cyan-400/15">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="size-4 text-cyan-300" aria-hidden="true" />
            Demo Activity ({timeline.length})
          </CardTitle>
          <CardDescription>
            Timeline of projects created or updated during this isolated demo
            session.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {timeline.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-8 text-center">
              <FolderGit2 className="mb-2 size-6 text-cyan-300/80" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-200">
                No demo activity recorded yet
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-400">
                Create or edit a demo project in the Research Workspace to build
                local history.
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
                        variant={item.kind === "project" ? "cyan" : "slate"}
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
    </DashboardShell>
  );
}
