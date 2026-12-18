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
import { ProjectEditForm } from "@/components/workspace/project-edit-form";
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
        pageTitle="Loading Demo Project"
        userEmail={demoSession.email}
        userName={displayName}
        role={demoSession.role}
        isDemoMode
        demoSession={demoSession}
      >
        <div className="rounded-xl border border-cyan-400/15 bg-card/80 p-6 text-xs text-slate-300">
          Reading demo project from browser storage...
        </div>
      </DashboardShell>
    );
  }

  if (!project) {
    return (
      <DashboardShell
        pageTitle="Demo Project Not Found"
        pageSubtitle="Not found in current browser demo storage"
        userEmail={demoSession.email}
        userName={displayName}
        role={demoSession.role}
        reducedMotion={workspace?.preferences.reduced_motion ?? false}
        isDemoMode
        demoSession={demoSession}
      >
        <Card className="border-cyan-400/20">
          <CardHeader>
            <CardTitle>Demo project unavailable</CardTitle>
            <CardDescription>
              This project does not exist in the active demo session storage or
              was cleared.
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

  return (
    <DashboardShell
      pageTitle={project.title}
      pageSubtitle={`Demo Slug: ${project.slug}`}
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

      <Card className="border-cyan-400/20">
        <CardHeader>
          <CardTitle className="text-base">
            {canEdit ? "Edit Demo Project" : "Demo Project Overview"}
          </CardTitle>
          <CardDescription>
            Changes persist in browser localStorage for this isolated demo
            session.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {canEdit ? (
            <ProjectEditForm project={project} demoSession={demoSession} />
          ) : (
            <div className="space-y-2 text-sm text-slate-300">
              <p>{project.description || "No description provided."}</p>
              <p className="font-mono text-xs text-slate-400">
                Last updated: {new Date(project.updated_at).toISOString()}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
