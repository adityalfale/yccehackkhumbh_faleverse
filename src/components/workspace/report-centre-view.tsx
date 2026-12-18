"use client";

import { Download, FileText, FolderPlus, Plus } from "lucide-react";
import Link from "next/link";
import { useActionState, useState, type FormEvent } from "react";
import {
  createReportAction,
  type EvidenceActionState,
} from "@/app/actions/evidence";
import { AuthFeedback } from "@/components/auth/auth-feedback";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDemoWorkspace } from "@/hooks/use-demo-workspace";
import { hasPermission } from "@/lib/auth/rbac";
import type { DemoSession } from "@/lib/demo/session";
import { createDemoReportInStorage } from "@/lib/demo/storage";
import { createReportSchema } from "@/lib/workspace/validation";
import type { UserRole } from "@/types/auth";
import type { ProjectRow, ResearchReportRow } from "@/types/database";

const INITIAL_STATE: EvidenceActionState = { status: "idle", message: "" };

interface ReportCentreViewProps {
  userEmail: string;
  userName?: string | null;
  role: UserRole | null;
  reducedMotion?: boolean;
  initialProjects?: ProjectRow[];
  initialReports?: ResearchReportRow[];
  demoSession?: DemoSession | null;
}

export function ReportCentreView({
  userEmail,
  userName,
  role,
  reducedMotion = false,
  initialProjects = [],
  initialReports = [],
  demoSession = null,
}: ReportCentreViewProps) {
  const { workspace } = useDemoWorkspace(demoSession);
  const isDemoMode = Boolean(demoSession);
  const canAuthor = hasPermission(role, "reports:manage_authorized");

  const projects = isDemoMode ? (workspace?.projects ?? []) : initialProjects;
  const reports = isDemoMode ? (workspace?.reports ?? []) : initialReports;
  const displayName = isDemoMode
    ? workspace?.fullName || demoSession?.fullName || userEmail
    : userName;

  const [serverState, formAction, isPending] = useActionState(
    createReportAction,
    INITIAL_STATE,
  );
  const [demoState, setDemoState] =
    useState<EvidenceActionState>(INITIAL_STATE);

  function handleDemoSubmit(event: FormEvent<HTMLFormElement>) {
    if (!demoSession) return;
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const parsed = createReportSchema.safeParse({
      projectId: String(fd.get("projectId") ?? ""),
      title: String(fd.get("title") ?? ""),
      summary: String(fd.get("summary") ?? ""),
      reportType: String(fd.get("reportType") ?? "aggregate_summary"),
      visibility: String(fd.get("visibility") ?? "project"),
      isExportable: true,
    });

    if (!parsed.success) {
      setDemoState({
        status: "error",
        message: "Please review the report fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    createDemoReportInStorage(demoSession, parsed.data);
    event.currentTarget.reset();
    setDemoState({
      status: "success",
      message: `Generated report "${parsed.data.title}".`,
    });
  }

  function exportReportMarkdown(report: ResearchReportRow) {
    const project = projects.find((p) => p.id === report.project_id);
    const md = [
      `# ${report.title}`,
      "",
      `- **Project**: ${project?.title ?? "Linked Project"}`,
      `- **Report Type**: ${report.report_type}`,
      `- **Visibility**: ${report.visibility}`,
      `- **Updated**: ${report.updated_at}`,
      "",
      "## Executive Summary",
      report.summary,
    ].join("\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bioscope-report-${report.id.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const state = isDemoMode ? demoState : serverState;

  return (
    <DashboardShell
      pageTitle="Report Centre"
      pageSubtitle="Author, review, and export permitted Nipah aggregate research reports"
      userEmail={userEmail}
      userName={displayName}
      role={role}
      reducedMotion={
        isDemoMode
          ? (workspace?.preferences.reduced_motion ?? false)
          : reducedMotion
      }
      isDemoMode={isDemoMode}
      demoSession={demoSession}
    >
      {canAuthor ? (
        <Card className="border-cyan-400/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="size-4 text-cyan-300" aria-hidden="true" />
              Generate Nipah Research Report
            </CardTitle>
            <CardDescription>
              Compile non-sensitive aggregate findings linked to an existing
              research project.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {projects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-6 text-center">
                <p className="text-sm font-medium text-slate-200">
                  Create a project before generating a report
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Reports are anchored to a research project for role-based
                  ownership and access control.
                </p>
                <Link
                  href="/workspace?new=1"
                  className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-cyan-400 px-4 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
                >
                  <FolderPlus className="size-3.5" aria-hidden="true" />
                  Create Research Project
                </Link>
              </div>
            ) : (
              <form
                action={isDemoMode ? undefined : formAction}
                onSubmit={isDemoMode ? handleDemoSubmit : undefined}
                className="space-y-4"
                noValidate
              >
                <AuthFeedback status={state.status} message={state.message} />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="rc-project">Target project</Label>
                    <select
                      id="rc-project"
                      name="projectId"
                      defaultValue={projects[0]?.id ?? ""}
                      className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-sm text-foreground"
                    >
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="rc-title">Report title</Label>
                    <Input
                      id="rc-title"
                      name="title"
                      required
                      placeholder="Nipah Surveillance & Literature Brief"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="rc-type">Report type</Label>
                    <select
                      id="rc-type"
                      name="reportType"
                      defaultValue="aggregate_summary"
                      className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-sm text-foreground"
                    >
                      <option value="aggregate_summary">
                        Aggregate Summary
                      </option>
                      <option value="public_health_brief">
                        Public Health Brief
                      </option>
                      <option value="educational_anatomy">
                        Educational Anatomy Brief
                      </option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="rc-visibility">Visibility</Label>
                    <select
                      id="rc-visibility"
                      name="visibility"
                      defaultValue="authorized_analysts"
                      className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-sm text-foreground"
                    >
                      <option value="private">Private</option>
                      <option value="project">Project Members</option>
                      <option value="authorized_analysts">
                        Authorised Public Health Analysts
                      </option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="rc-summary">Executive summary</Label>
                  <textarea
                    id="rc-summary"
                    name="summary"
                    rows={4}
                    required
                    placeholder="Document verified aggregate findings, source citations, and limitations..."
                    className="w-full rounded-lg border border-input bg-[#081224]/90 px-3 py-2 text-sm text-foreground"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isPending}
                  className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Generate &amp; Save Report
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      ) : null}

      <Card className="border-cyan-400/15">
        <CardHeader>
          <CardTitle className="text-base">
            Authorised Research Reports ({reports.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {reports.length === 0 ? (
            <div className="rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-8 text-center text-xs text-slate-400">
              No research reports generated yet.
            </div>
          ) : (
            <ul className="space-y-3">
              {reports.map((report) => (
                <li
                  key={report.id}
                  className="rounded-xl border border-cyan-400/15 bg-[#081224]/75 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <Link
                        href={`/projects/${report.project_id}`}
                        className="text-sm font-medium text-slate-100 hover:text-cyan-300"
                      >
                        {report.title}
                      </Link>
                      <p className="font-mono text-[11px] text-slate-400">
                        {report.report_type} •{" "}
                        {new Date(report.updated_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="teal">{report.visibility}</Badge>
                      {report.is_exportable ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => exportReportMarkdown(report)}
                        >
                          <Download className="size-3.5" aria-hidden="true" />
                          Export .md
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {report.summary}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
