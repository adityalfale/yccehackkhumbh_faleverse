"use client";

import { ArrowLeft } from "lucide-react";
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
import { ProjectDetailTabs } from "@/components/workspace/project-detail-tabs";
import { useDemoWorkspace } from "@/hooks/use-demo-workspace";
import type { DemoSession } from "@/lib/demo/session";
import { RESEARCH_DOMAIN_LABELS } from "@/lib/workspace/validation";

export function DemoProjectDetailView({
  demoSession,
  projectId,
}: {
  demoSession: DemoSession;
  projectId: string;
}) {
  const { workspace, hydrated } = useDemoWorkspace(demoSession);
  const displayName = workspace?.fullName || demoSession.fullName;
  const project =
    workspace?.projects.find((item) => item.id === projectId) ?? null;

  if (!hydrated) {
    return (
      <DashboardShell
        pageTitle="Loading Project"
        userEmail={demoSession.email}
        userName={displayName}
        role={demoSession.role}
        isDemoMode
        demoSession={demoSession}
      >
        <div className="rounded-xl border border-cyan-400/15 bg-card/80 p-6 text-xs text-slate-300">
          Loading project workspace...
        </div>
      </DashboardShell>
    );
  }

  if (!project) {
    return (
      <DashboardShell
        pageTitle="Project Not Found"
        pageSubtitle="Not found in browser demo storage"
        userEmail={demoSession.email}
        userName={displayName}
        role={demoSession.role}
        reducedMotion={workspace?.preferences.reduced_motion ?? false}
        isDemoMode
        demoSession={demoSession}
      >
        <Card className="border-cyan-400/20">
          <CardHeader>
            <CardTitle>Project unavailable</CardTitle>
            <CardDescription>
              This project does not exist in the current demo workspace.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/workspace"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-cyan-400 px-4 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Back to Research Workspace
            </Link>
          </CardContent>
        </Card>
      </DashboardShell>
    );
  }

  const canEdit =
    demoSession.role === "researcher" &&
    project.owner_id === demoSession.sessionId;
  const publications =
    workspace?.publications.filter((p) => p.project_id === project.id) ?? [];
  const notes =
    workspace?.researchNotes.filter((n) => n.project_id === project.id) ?? [];
  const surveillance =
    workspace?.surveillanceRecords.filter((s) => s.project_id === project.id) ??
    [];
  const reports =
    workspace?.reports.filter((r) => r.project_id === project.id) ?? [];

  return (
    <DashboardShell
      pageTitle={project.title}
      pageSubtitle={RESEARCH_DOMAIN_LABELS[project.research_domain]}
      userEmail={demoSession.email}
      userName={displayName}
      role={demoSession.role}
      reducedMotion={workspace?.preferences.reduced_motion ?? false}
      isDemoMode
      demoSession={demoSession}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/workspace"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:underline"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to Research Workspace
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="cyan">
            {RESEARCH_DOMAIN_LABELS[project.research_domain]}
          </Badge>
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
        </div>
      </div>

      <ProjectDetailTabs
        project={project}
        members={[]}
        publications={publications}
        notes={notes}
        surveillance={surveillance}
        reports={reports}
        activityLogs={workspace?.activityLogs ?? []}
        canEdit={canEdit}
        demoSession={demoSession}
      />
    </DashboardShell>
  );
}
