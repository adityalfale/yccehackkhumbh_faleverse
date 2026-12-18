"use client";

import {
  Archive,
  Download,
  FileSpreadsheet,
  FileText,
  FolderPlus,
  Pencil,
  Plus,
  Printer,
  Save,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useActionState, useMemo, useState, type FormEvent } from "react";
import {
  createReportAction,
  type EvidenceActionState,
  updateReportAction,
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
import {
  createDemoReportInStorage,
  updateDemoReportInStorage,
} from "@/lib/demo/storage";
import { serializeRowsToCsv } from "@/lib/workspace/csv-surveillance";
import {
  createReportSchema,
  updateReportSchema,
} from "@/lib/workspace/validation";
import type { UserRole } from "@/types/auth";
import type {
  AggregateSurveillanceRow,
  DatasetMetadataRow,
  ProjectRow,
  PublicationRow,
  ReportMetricsRow,
  ReportType,
  ReportVisibility,
  ResearchReportRow,
} from "@/types/database";

const INITIAL_STATE: EvidenceActionState = { status: "idle", message: "" };

function getReportWorkflowStatus(
  report: ResearchReportRow,
): "draft" | "archived" | "published" {
  const meta =
    typeof report.aggregate_metadata === "object" &&
    report.aggregate_metadata !== null
      ? (report.aggregate_metadata as { status?: string })
      : {};
  if (meta.status === "archived") return "archived";
  if (meta.status === "draft" || !report.published_at) return "draft";
  return "published";
}

export function buildEvalReportMarkdown(params: {
  report: ResearchReportRow;
  project: ProjectRow | undefined;
  authorName: string;
  publications: PublicationRow[];
  datasets: DatasetMetadataRow[];
  surveillance: AggregateSurveillanceRow[];
  metrics: ReportMetricsRow[];
}): string {
  const {
    report,
    project,
    authorName,
    publications,
    datasets,
    surveillance,
    metrics,
  } = params;

  const projectPubs = publications.filter((p) => p.project_id === report.project_id);
  const projectDatasets = datasets.filter((d) => d.project_id === report.project_id);
  const projectSurv = surveillance.filter((s) => s.project_id === report.project_id);
  const projectMetrics = metrics.filter(
    (m) => m.project_id === report.project_id || m.project_id === null,
  );

  const fmtNum = (val: number | null | undefined) =>
    val === null || val === undefined || !Number.isFinite(val)
      ? "Not available"
      : String(val);

  const missingEvidence: string[] = [];
  if (projectPubs.length === 0) missingEvidence.push("Linked peer-reviewed or agency publications");
  if (projectDatasets.length === 0) missingEvidence.push("Registered dataset metadata entries");
  if (projectSurv.length === 0) missingEvidence.push("Imported aggregate surveillance rows");
  if (projectMetrics.length === 0) missingEvidence.push("Published model evaluation metrics");

  return [
    `# BioScope Evaluation & Research Report`,
    "",
    `1. **Project title**: ${project?.title ?? "Not available"}`,
    `2. **Report author**: ${authorName || "Not available"}`,
    `3. **Date generated**: ${new Date().toISOString()}`,
    `4. **Research objective**: ${project?.description || report.summary || "Not available"}`,
    "",
    `5. **Source references** (${projectPubs.length}):`,
    ...(projectPubs.length > 0
      ? projectPubs.map(
          (p) => `- ${p.title} (${p.source_org}, ${p.publication_date || "Not available"}): ${p.source_url}`,
        )
      : ["- Not available"]),
    "",
    `6. **Dataset metadata** (${projectDatasets.length}):`,
    ...(projectDatasets.length > 0
      ? projectDatasets.map(
          (d) => `- ${d.dataset_name} (${d.publishing_org}, status: ${d.verification_status}) — ${d.source_reference}`,
        )
      : ["- Not available"]),
    "",
    `7. **Imported aggregate statistics** (${projectSurv.length} records):`,
    ...(projectSurv.length > 0
      ? projectSurv.slice(0, 15).map(
          (s) =>
            `- ${s.reporting_period} | ${s.country} / ${s.state_or_region} | Cases: ${fmtNum(s.published_case_count)} | Recoveries: ${fmtNum(s.published_recovery_count)} | Deaths: ${fmtNum(s.published_death_count)} | Source: ${s.source_reference}`,
        )
      : ["- Not available"]),
    "",
    `8. **Published evaluation results** (${projectMetrics.length}):`,
    ...(projectMetrics.length > 0
      ? projectMetrics.map(
          (m) =>
            `- ${m.report_title}: AUROC=${fmtNum(m.auroc)}, Recall=${fmtNum(m.recall)}, Precision=${fmtNum(m.precision_score)}, F1=${fmtNum(m.f1_score)}, Samples=${fmtNum(m.sample_count)}`,
        )
      : ["- AUROC: Not available", "- Recall: Not available", "- Precision: Not available", "- F1 Score: Not available"]),
    "",
    `9. **Baseline comparison**:`,
    ...(projectMetrics.length > 0
      ? projectMetrics.map((m) => `- ${m.report_title}: ${m.reported_baseline || "Not available"}`)
      : ["- Not available"]),
    "",
    `10. **Evaluation methodology as reported**:`,
    ...(projectMetrics.length > 0
      ? projectMetrics.map((m) => `- ${m.report_title}: ${m.evaluation_method || "Not available"}`)
      : ["- Not available"]),
    "",
    `11. **Data provenance**:`,
    `Generated from researcher-owned aggregate workspace records and verified public health agency references only (WHO, CDC, NCDC, ICMR/NIV).`,
    "",
    `12. **Limitations**:`,
    ...(projectMetrics.length > 0
      ? projectMetrics.map((m) => `- ${m.limitations || "Not available"}`)
      : ["- Aggregate reporting counts cannot replace clinical records; educational visualisations do not predict outbreaks."]),
    "",
    `13. **Missing evidence**:`,
    ...(missingEvidence.length > 0 ? missingEvidence.map((item) => `- ${item}`) : ["- None flagged"]),
    "",
    `14. **Software verification results**:`,
    `BioScope software correctness is verified locally via ESLint, TypeScript, Vitest, and Next.js production builds (distinct from scientific model performance).`,
    "",
    `15. **References**:`,
    report.summary,
  ].join("\n");
}

interface ReportCentreViewProps {
  userEmail: string;
  userName?: string | null;
  role: UserRole | null;
  reducedMotion?: boolean;
  initialProjects?: ProjectRow[];
  initialReports?: ResearchReportRow[];
  initialPublications?: PublicationRow[];
  initialDatasets?: DatasetMetadataRow[];
  initialSurveillance?: AggregateSurveillanceRow[];
  initialMetrics?: ReportMetricsRow[];
  demoSession?: DemoSession | null;
}

export function ReportCentreView({
  userEmail,
  userName,
  role,
  reducedMotion = false,
  initialProjects = [],
  initialReports = [],
  initialPublications = [],
  initialDatasets = [],
  initialSurveillance = [],
  initialMetrics = [],
  demoSession = null,
}: ReportCentreViewProps) {
  const { workspace } = useDemoWorkspace(demoSession);
  const isDemoMode = Boolean(demoSession);
  const canAuthor = hasPermission(role, "reports:manage_authorized");

  const projects = isDemoMode ? (workspace?.projects ?? []) : initialProjects;
  const reports = useMemo(
    () => (isDemoMode ? (workspace?.reports ?? []) : initialReports),
    [isDemoMode, workspace?.reports, initialReports],
  );
  const publications = isDemoMode
    ? (workspace?.publications ?? [])
    : initialPublications;
  const datasets = isDemoMode
    ? (workspace?.datasetMetadata ?? [])
    : initialDatasets;
  const surveillance = isDemoMode
    ? (workspace?.surveillanceRecords ?? [])
    : initialSurveillance;
  const metrics = isDemoMode ? (workspace?.reportMetrics ?? []) : initialMetrics;

  const displayName = isDemoMode
    ? workspace?.fullName || demoSession?.fullName || userEmail
    : userName;

  const [searchQuery, setSearchQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "published" | "draft" | "archived"
  >("all");
  const [editingReport, setEditingReport] = useState<ResearchReportRow | null>(
    null,
  );
  const [saveModeInput, setSaveModeInput] = useState<"publish" | "draft">("publish");

  const [createServerState, createFormAction, createPending] = useActionState(
    createReportAction,
    INITIAL_STATE,
  );
  const [updateServerState, updateFormAction, updatePending] = useActionState(
    updateReportAction,
    INITIAL_STATE,
  );
  const [demoState, setDemoState] =
    useState<EvidenceActionState>(INITIAL_STATE);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      if (projectFilter !== "all" && r.project_id !== projectFilter) {
        return false;
      }
      const st = getReportWorkflowStatus(r);
      if (statusFilter !== "all" && st !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.report_type.toLowerCase().includes(q)
      );
    });
  }, [reports, searchQuery, projectFilter, statusFilter]);

  function handleDemoSubmit(event: FormEvent<HTMLFormElement>) {
    if (!demoSession) return;
    event.preventDefault();
    const fd = new FormData(event.currentTarget);

    if (editingReport) {
      const parsed = updateReportSchema.safeParse({
        reportId: editingReport.id,
        title: String(fd.get("title") ?? ""),
        summary: String(fd.get("summary") ?? ""),
        reportType: String(fd.get("reportType") ?? "aggregate_summary") as ReportType,
        visibility: String(fd.get("visibility") ?? "project") as ReportVisibility,
        saveMode: saveModeInput,
      });

      if (!parsed.success) {
        setDemoState({
          status: "error",
          message: "Please review the report fields.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        });
        return;
      }

      updateDemoReportInStorage(demoSession, parsed.data);
      setEditingReport(null);
      event.currentTarget.reset();
      setDemoState({
        status: "success",
        message: `Updated report "${parsed.data.title}".`,
      });
      return;
    }

    const parsed = createReportSchema.safeParse({
      projectId: String(fd.get("projectId") ?? ""),
      title: String(fd.get("title") ?? ""),
      summary: String(fd.get("summary") ?? ""),
      reportType: String(fd.get("reportType") ?? "aggregate_summary"),
      visibility: String(fd.get("visibility") ?? "project"),
      isExportable: true,
      isDraft: saveModeInput === "draft",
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
      message:
        saveModeInput === "draft"
          ? `Saved draft "${parsed.data.title}".`
          : `Generated report "${parsed.data.title}".`,
    });
  }

  function triggerDownload(filename: string, text: string, mime: string) {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportEvalReportMd(report: ResearchReportRow) {
    const project = projects.find((p) => p.id === report.project_id);
    const md = buildEvalReportMarkdown({
      report,
      project,
      authorName: displayName || userEmail,
      publications,
      datasets,
      surveillance,
      metrics,
    });
    triggerDownload("EVAL_REPORT.md", md, "text/markdown;charset=utf-8");
  }

  function exportAllReportsCsv() {
    const csv = serializeRowsToCsv(
      ["id", "title", "project", "type", "visibility", "status", "summary", "updated_at"],
      filteredReports.map((r) => [
        r.id,
        r.title,
        projects.find((p) => p.id === r.project_id)?.title ?? r.project_id,
        r.report_type,
        r.visibility,
        getReportWorkflowStatus(r),
        r.summary,
        r.updated_at,
      ]),
    );
    triggerDownload("bioscope-reports.csv", csv, "text/csv;charset=utf-8");
  }

  const state = isDemoMode
    ? demoState
    : editingReport
      ? updateServerState
      : createServerState;
  const isPending = createPending || updatePending;

  return (
    <DashboardShell
      pageTitle="Report Centre"
      pageSubtitle="Author, edit drafts, archive, and export EVAL_REPORT.md and CSV research reports"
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
        <Card className="border-cyan-400/20 print:hidden">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="size-4 text-cyan-300" aria-hidden="true" />
                {editingReport
                  ? `Editing Report: ${editingReport.title}`
                  : "Generate Nipah Research Report"}
              </CardTitle>
              {editingReport ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingReport(null)}
                >
                  Cancel edit
                </Button>
              ) : null}
            </div>
            <CardDescription>
              Compile non-sensitive aggregate findings linked to an existing
              research project or save an internal draft.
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
                key={editingReport?.id ?? "new-report"}
                action={
                  isDemoMode
                    ? undefined
                    : editingReport
                      ? updateFormAction
                      : createFormAction
                }
                onSubmit={isDemoMode ? handleDemoSubmit : undefined}
                className="space-y-4"
                noValidate
              >
                <AuthFeedback status={state.status} message={state.message} />

                {editingReport ? (
                  <input type="hidden" name="reportId" value={editingReport.id} />
                ) : null}
                <input type="hidden" name="saveMode" value={saveModeInput} />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="rc-project">Target project</Label>
                    <select
                      id="rc-project"
                      name="projectId"
                      disabled={Boolean(editingReport)}
                      defaultValue={editingReport?.project_id ?? projects[0]?.id ?? ""}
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
                      defaultValue={editingReport?.title ?? ""}
                      placeholder="Nipah Surveillance & Literature Brief"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="rc-type">Report type</Label>
                    <select
                      id="rc-type"
                      name="reportType"
                      defaultValue={editingReport?.report_type ?? "aggregate_summary"}
                      className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-sm text-foreground"
                    >
                      <option value="aggregate_summary">Aggregate Summary</option>
                      <option value="public_health_brief">Public Health Brief</option>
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
                      defaultValue={editingReport?.visibility ?? "authorized_analysts"}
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
                    defaultValue={editingReport?.summary ?? ""}
                    placeholder="Document verified aggregate findings, source citations, and limitations..."
                    className="w-full rounded-lg border border-input bg-[#081224]/90 px-3 py-2 text-sm text-foreground"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="submit"
                    disabled={isPending}
                    onClick={() => setSaveModeInput("publish")}
                    className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300"
                  >
                    <Plus className="size-4" aria-hidden="true" />
                    {editingReport ? "Update & Publish" : "Generate & Publish"}
                  </Button>
                  <Button
                    type="submit"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => setSaveModeInput("draft")}
                  >
                    <Save className="size-4" aria-hidden="true" />
                    Save Draft
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* Filter & Export Controls */}
      <Card className="border-cyan-400/15">
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">
              Authorised Research Reports ({filteredReports.length})
            </CardTitle>
            <div className="flex flex-wrap gap-2 print:hidden">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={filteredReports.length === 0}
                onClick={exportAllReportsCsv}
              >
                <FileSpreadsheet className="size-3.5" aria-hidden="true" />
                Download CSV
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => window.print()}
              >
                <Printer className="size-3.5" aria-hidden="true" />
                Print / PDF
              </Button>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3 print:hidden">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search reports..."
                aria-label="Search reports"
                className="pl-8 text-xs"
              />
            </div>

            <select
              aria-label="Filter reports by project"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-xs text-foreground"
            >
              <option value="all">All projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter reports by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as "all" | "published" | "draft" | "archived",
                )
              }
              className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-xs text-foreground"
            >
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Drafts</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </CardHeader>

        <CardContent>
          {filteredReports.length === 0 ? (
            <div className="rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-8 text-center text-xs text-slate-400">
              No research reports match the current filter.
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredReports.map((report) => {
                const status = getReportWorkflowStatus(report);
                return (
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
                      <div className="flex flex-wrap items-center gap-2 print:hidden">
                        <Badge
                          variant={
                            status === "archived"
                              ? "slate"
                              : status === "draft"
                                ? "amber"
                                : "teal"
                          }
                        >
                          {status}
                        </Badge>
                        {canAuthor ? (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setEditingReport(report)}
                            >
                              <Pencil className="size-3.5" aria-hidden="true" />
                              Edit
                            </Button>
                            {status !== "archived" ? (
                              isDemoMode ? (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    if (!demoSession) return;
                                    updateDemoReportInStorage(demoSession, {
                                      reportId: report.id,
                                      title: report.title,
                                      summary: report.summary,
                                      reportType: report.report_type,
                                      visibility: report.visibility,
                                      saveMode: "archive",
                                    });
                                    setDemoState({
                                      status: "success",
                                      message: `Archived "${report.title}".`,
                                    });
                                  }}
                                >
                                  <Archive className="size-3.5" aria-hidden="true" />
                                  Archive
                                </Button>
                              ) : (
                                <form action={updateFormAction}>
                                  <input type="hidden" name="reportId" value={report.id} />
                                  <input type="hidden" name="title" value={report.title} />
                                  <input type="hidden" name="summary" value={report.summary} />
                                  <input
                                    type="hidden"
                                    name="reportType"
                                    value={report.report_type}
                                  />
                                  <input
                                    type="hidden"
                                    name="visibility"
                                    value={report.visibility}
                                  />
                                  <input type="hidden" name="saveMode" value="archive" />
                                  <Button type="submit" variant="ghost" size="sm">
                                    <Archive className="size-3.5" aria-hidden="true" />
                                    Archive
                                  </Button>
                                </form>
                              )
                            ) : null}
                          </>
                        ) : null}
                        {report.is_exportable ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => exportEvalReportMd(report)}
                          >
                            <Download className="size-3.5" aria-hidden="true" />
                            EVAL_REPORT.md
                          </Button>
                        ) : null}
                      </div>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      {report.summary}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
