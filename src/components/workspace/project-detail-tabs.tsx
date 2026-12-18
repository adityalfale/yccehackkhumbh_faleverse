"use client";

import {
  Activity,
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FolderGit2,
  Loader2,
  NotebookPen,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { useActionState, useMemo, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import {
  addPublicationAction,
  createReportAction,
  deletePublicationAction,
  deleteResearchNoteAction,
  importAggregateSurveillanceAction,
  saveResearchNoteAction,
  type EvidenceActionState,
} from "@/app/actions/evidence";
import { AuthFeedback } from "@/components/auth/auth-feedback";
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
import { ProjectEditForm } from "@/components/workspace/project-edit-form";
import type { DemoSession } from "@/lib/demo/session";
import {
  addDemoPublicationInStorage,
  createDemoReportInStorage,
  deleteDemoPublicationInStorage,
  deleteDemoResearchNoteInStorage,
  importDemoSurveillanceRowsInStorage,
  saveDemoResearchNoteInStorage,
} from "@/lib/demo/storage";
import { buildActivityTimeline } from "@/lib/workspace/analytics";
import {
  serializeRowsToCsv,
  validateAggregateSurveillanceCsv,
  validateSurveillanceCsvFileMeta,
  type CsvValidationReport,
} from "@/lib/workspace/csv-surveillance";
import {
  createPublicationSchema,
  createReportSchema,
  PUBLICATION_CATEGORIES,
  PUBLICATION_CATEGORY_LABELS,
  RESEARCH_DOMAIN_LABELS,
  researchNoteSchema,
} from "@/lib/workspace/validation";
import type {
  ActivityLogRow,
  AggregateSurveillanceRow,
  ProjectMemberRow,
  ProjectRow,
  PublicationRow,
  ResearchNoteRow,
  ResearchReportRow,
} from "@/types/database";

const INITIAL_ACTION_STATE: EvidenceActionState = {
  status: "idle",
  message: "",
};

type ProjectTabId =
  | "overview"
  | "publications"
  | "aggregate"
  | "notes"
  | "reports"
  | "history";

const TABS: Array<{ id: ProjectTabId; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "publications", label: "Publications" },
  { id: "aggregate", label: "Aggregate Data" },
  { id: "notes", label: "Research Notes" },
  { id: "reports", label: "Reports" },
  { id: "history", label: "Activity History" },
];

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

interface ProjectDetailTabsProps {
  project: ProjectRow;
  members: ProjectMemberRow[];
  publications: PublicationRow[];
  notes: ResearchNoteRow[];
  surveillance: AggregateSurveillanceRow[];
  reports: ResearchReportRow[];
  activityLogs?: ActivityLogRow[];
  canEdit: boolean;
  demoSession?: DemoSession | null;
}

export function ProjectDetailTabs({
  project,
  members,
  publications,
  notes,
  surveillance,
  reports,
  activityLogs = [],
  canEdit,
  demoSession = null,
}: ProjectDetailTabsProps) {
  const [activeTab, setActiveTab] = useState<ProjectTabId>("overview");

  // Publications state
  const [pubSearch, setPubSearch] = useState("");
  const [pubServerState, pubServerAction, pubPending] = useActionState(
    addPublicationAction,
    INITIAL_ACTION_STATE,
  );
  const [pubDemoState, setPubDemoState] =
    useState<EvidenceActionState>(INITIAL_ACTION_STATE);

  // Notes state
  const [editingNote, setEditingNote] = useState<ResearchNoteRow | null>(null);
  const [noteServerState, noteServerAction, notePending] = useActionState(
    saveResearchNoteAction,
    INITIAL_ACTION_STATE,
  );
  const [noteDemoState, setNoteDemoState] =
    useState<EvidenceActionState>(INITIAL_ACTION_STATE);

  // CSV Surveillance state
  const [csvText, setCsvText] = useState("");
  const [csvFileError, setCsvFileError] = useState<string | null>(null);
  const [csvPreviewReport, setCsvPreviewReport] =
    useState<CsvValidationReport | null>(null);
  const [survSearch, setSurvSearch] = useState("");
  const [csvServerState, csvServerAction, csvPending] = useActionState(
    importAggregateSurveillanceAction,
    INITIAL_ACTION_STATE,
  );
  const [csvDemoState, setCsvDemoState] =
    useState<EvidenceActionState>(INITIAL_ACTION_STATE);

  // Reports state
  const [repServerState, repServerAction, repPending] = useActionState(
    createReportAction,
    INITIAL_ACTION_STATE,
  );
  const [repDemoState, setRepDemoState] =
    useState<EvidenceActionState>(INITIAL_ACTION_STATE);

  const filteredPublications = useMemo(() => {
    const q = pubSearch.trim().toLowerCase();
    if (!q) return publications;
    return publications.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.source_org.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q),
    );
  }, [publications, pubSearch]);

  const filteredSurveillance = useMemo(() => {
    const q = survSearch.trim().toLowerCase();
    if (!q) return surveillance;
    return surveillance.filter(
      (r) =>
        r.country.toLowerCase().includes(q) ||
        r.state_or_region.toLowerCase().includes(q) ||
        r.reporting_period.toLowerCase().includes(q) ||
        r.source_reference.toLowerCase().includes(q),
    );
  }, [surveillance, survSearch]);

  const projectTimeline = useMemo(
    () =>
      buildActivityTimeline(
        [project],
        reports,
        activityLogs.filter((l) => l.resource_id === project.id),
        20,
        publications,
      ),
    [project, reports, activityLogs, publications],
  );

  // Demo handlers
  function handleDemoAddPublication(event: FormEvent<HTMLFormElement>) {
    if (!demoSession) return;
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const parsed = createPublicationSchema.safeParse({
      projectId: project.id,
      title: String(fd.get("title") ?? ""),
      sourceOrg: String(fd.get("sourceOrg") ?? ""),
      publicationDate: String(fd.get("publicationDate") ?? "") || "Unavailable",
      sourceUrl: String(fd.get("sourceUrl") ?? ""),
      summary: String(fd.get("summary") ?? ""),
      category: String(fd.get("category") ?? "published_literature"),
      lastReviewedDate:
        String(fd.get("lastReviewedDate") ?? "") || "Unavailable",
    });

    if (!parsed.success) {
      setPubDemoState({
        status: "error",
        message: "Please review the publication fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    addDemoPublicationInStorage(demoSession, parsed.data);
    event.currentTarget.reset();
    setPubDemoState({
      status: "success",
      message: `Saved publication "${parsed.data.title}" to demo workspace.`,
    });
  }

  function handleDemoSaveNote(event: FormEvent<HTMLFormElement>) {
    if (!demoSession) return;
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const parsed = researchNoteSchema.safeParse({
      noteId: editingNote?.id ?? "",
      projectId: project.id,
      title: String(fd.get("title") ?? ""),
      content: String(fd.get("content") ?? ""),
    });

    if (!parsed.success) {
      setNoteDemoState({
        status: "error",
        message: "Please review the research note fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    saveDemoResearchNoteInStorage(demoSession, parsed.data);
    event.currentTarget.reset();
    setEditingNote(null);
    setNoteDemoState({
      status: "success",
      message: "Research note saved locally.",
    });
  }

  function readDroppedOrSelectedCsvFile(file: File) {
    const metaError = validateSurveillanceCsvFileMeta(file.name);
    if (metaError) {
      setCsvFileError(metaError);
      setCsvPreviewReport(null);
      return;
    }
    setCsvFileError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      setCsvText(text);
      setCsvPreviewReport(validateAggregateSurveillanceCsv(text));
    };
    reader.readAsText(file);
  }

  function handleCsvFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    readDroppedOrSelectedCsvFile(file);
  }

  function handleCsvDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (file) {
      readDroppedOrSelectedCsvFile(file);
    }
  }

  function handleValidateCsvClick() {
    setCsvFileError(null);
    setCsvPreviewReport(validateAggregateSurveillanceCsv(csvText));
  }

  function handleDemoImportCsv(event: FormEvent<HTMLFormElement>) {
    if (!demoSession) return;
    event.preventDefault();
    const report = validateAggregateSurveillanceCsv(csvText);
    setCsvPreviewReport(report);
    if (!report.valid) {
      setCsvDemoState({
        status: "error",
        message:
          report.errors[0]?.message ??
          "Fix validation errors before importing.",
      });
      return;
    }

    const res = importDemoSurveillanceRowsInStorage(
      demoSession,
      project.id,
      report.validRows,
    );
    setCsvText("");
    setCsvPreviewReport(null);
    setCsvDemoState({
      status: "success",
      message: `Imported ${res.insertedCount} aggregate record(s)${
        res.skippedDuplicates > 0
          ? ` (${res.skippedDuplicates} duplicate skipped)`
          : ""
      }.`,
    });
  }

  function handleDemoCreateReport(event: FormEvent<HTMLFormElement>) {
    if (!demoSession) return;
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const parsed = createReportSchema.safeParse({
      projectId: project.id,
      title: String(fd.get("title") ?? ""),
      summary: String(fd.get("summary") ?? ""),
      reportType: String(fd.get("reportType") ?? "aggregate_summary"),
      visibility: String(fd.get("visibility") ?? "project"),
      isExportable: true,
    });

    if (!parsed.success) {
      setRepDemoState({
        status: "error",
        message: "Please review the report fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    createDemoReportInStorage(demoSession, parsed.data);
    event.currentTarget.reset();
    setRepDemoState({
      status: "success",
      message: `Generated report "${parsed.data.title}".`,
    });
  }

  function exportSurveillanceCsv() {
    const csv = serializeRowsToCsv(
      [
        "reporting_period",
        "country",
        "state_or_region",
        "published_case_count",
        "published_recovery_count",
        "published_death_count",
        "source_reference",
      ],
      filteredSurveillance.map((r) => [
        r.reporting_period,
        r.country,
        r.state_or_region,
        r.published_case_count,
        r.published_recovery_count,
        r.published_death_count,
        r.source_reference,
      ]),
    );
    triggerDownload(`${project.slug}-surveillance.csv`, csv, "text/csv;charset=utf-8");
  }

  function exportReportMarkdown(report: ResearchReportRow) {
    const md = [
      `# ${report.title}`,
      "",
      `- **Project**: ${project.title}`,
      `- **Report Type**: ${report.report_type}`,
      `- **Visibility**: ${report.visibility}`,
      `- **Updated**: ${report.updated_at}`,
      "",
      "## Summary",
      report.summary,
      "",
      `## Linked Counts`,
      `- Saved Publications: ${publications.length}`,
      `- Aggregate Surveillance Records: ${surveillance.length}`,
      `- Research Notes: ${notes.length}`,
    ].join("\n");
    triggerDownload(
      `${project.slug}-${report.id.slice(0, 8)}.md`,
      md,
      "text/markdown;charset=utf-8",
    );
  }

  const pubState = demoSession ? pubDemoState : pubServerState;
  const noteState = demoSession ? noteDemoState : noteServerState;
  const csvState = demoSession ? csvDemoState : csvServerState;
  const repState = demoSession ? repDemoState : repServerState;

  return (
    <div className="space-y-6">
      {/* Tab Bar */}
      <div
        role="tablist"
        aria-label="Project sections"
        className="flex flex-wrap gap-1.5 rounded-2xl border border-cyan-400/15 bg-[#081224]/85 p-2"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium transition-colors ${
                isActive
                  ? "border border-cyan-400/40 bg-cyan-400/15 text-cyan-200"
                  : "text-slate-300 hover:bg-[#10203a] hover:text-slate-100"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="border-cyan-400/20 lg:col-span-7">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FolderGit2 className="size-4 text-cyan-300" aria-hidden="true" />
                {canEdit ? "Project Configuration" : "Project Overview"}
              </CardTitle>
              <CardDescription>
                Domain: {RESEARCH_DOMAIN_LABELS[project.research_domain]}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {canEdit ? (
                <ProjectEditForm project={project} demoSession={demoSession} />
              ) : (
                <div className="space-y-3 text-sm text-slate-300">
                  <p>{project.description || "No description provided."}</p>
                  <p className="font-mono text-xs text-slate-400">
                    Updated: {new Date(project.updated_at).toLocaleString()}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6 lg:col-span-5">
            <Card className="border-cyan-400/15">
              <CardHeader>
                <CardTitle className="text-base">Evidence Summary</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-cyan-400/15 bg-[#081224]/70 p-3">
                  <p className="text-slate-400">Publications</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-slate-100">
                    {publications.length}
                  </p>
                </div>
                <div className="rounded-xl border border-cyan-400/15 bg-[#081224]/70 p-3">
                  <p className="text-slate-400">Aggregate Rows</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-slate-100">
                    {surveillance.length}
                  </p>
                </div>
                <div className="rounded-xl border border-cyan-400/15 bg-[#081224]/70 p-3">
                  <p className="text-slate-400">Research Notes</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-slate-100">
                    {notes.length}
                  </p>
                </div>
                <div className="rounded-xl border border-cyan-400/15 bg-[#081224]/70 p-3">
                  <p className="text-slate-400">Reports</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-slate-100">
                    {reports.length}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-cyan-400/15">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Users className="size-4 text-teal-300" aria-hidden="true" />
                  Collaborators ({members.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {members.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-4 text-xs text-slate-400">
                    Managed by project owner.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {members.map((member) => (
                      <li
                        key={member.id}
                        className="flex items-center justify-between rounded-xl border border-cyan-400/10 bg-[#081224]/70 px-3 py-2 text-xs"
                      >
                        <span className="text-slate-200">Collaborator</span>
                        <Badge variant="slate">{member.member_role}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}

      {/* TAB 2: PUBLICATIONS */}
      {activeTab === "publications" ? (
        <div className="space-y-6">
          {canEdit ? (
            <Card className="border-cyan-400/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <BookOpen className="size-4 text-cyan-300" aria-hidden="true" />
                  Add Nipah Publication Reference
                </CardTitle>
                <CardDescription>
                  Save verified WHO, CDC, NCDC, ICMR, or peer-reviewed URLs to
                  this project.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  action={demoSession ? undefined : pubServerAction}
                  onSubmit={demoSession ? handleDemoAddPublication : undefined}
                  className="space-y-4"
                  noValidate
                >
                  <input type="hidden" name="projectId" value={project.id} />
                  <AuthFeedback
                    status={pubState.status}
                    message={pubState.message}
                  />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="pub-title">Publication title</Label>
                      <Input
                        id="pub-title"
                        name="title"
                        required
                        placeholder="Nipah virus — Fact sheet"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="pub-org">Source organisation</Label>
                      <Input
                        id="pub-org"
                        name="sourceOrg"
                        required
                        placeholder="World Health Organization (WHO)"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="pub-date">Publication date</Label>
                      <Input
                        id="pub-date"
                        name="publicationDate"
                        placeholder="2023 or Unavailable"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="pub-url">Source URL</Label>
                      <Input
                        id="pub-url"
                        name="sourceUrl"
                        type="url"
                        required
                        placeholder="https://www.who.int/..."
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="pub-category">Category</Label>
                      <select
                        id="pub-category"
                        name="category"
                        defaultValue="published_literature"
                        className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-sm text-foreground"
                      >
                        {PUBLICATION_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {PUBLICATION_CATEGORY_LABELS[cat]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pub-summary">Summary</Label>
                    <textarea
                      id="pub-summary"
                      name="summary"
                      rows={3}
                      placeholder="Key published findings or guidance summary..."
                      className="w-full rounded-lg border border-input bg-[#081224]/90 px-3 py-2 text-sm text-foreground"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={pubPending}
                    className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300"
                  >
                    {pubPending ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Plus className="size-4" aria-hidden="true" />
                    )}
                    Save Publication
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : null}

          <Card className="border-cyan-400/15">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">
                  Saved Publications ({filteredPublications.length})
                </CardTitle>
              </div>
              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  aria-label="Search project publications"
                  value={pubSearch}
                  onChange={(e) => setPubSearch(e.target.value)}
                  placeholder="Filter publications..."
                  className="pl-8"
                />
              </div>
            </CardHeader>
            <CardContent>
              {filteredPublications.length === 0 ? (
                <div className="rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-6 text-center text-xs text-slate-400">
                  No publications linked to this project yet.
                </div>
              ) : (
                <ul className="space-y-3">
                  {filteredPublications.map((pub) => (
                    <li
                      key={pub.id}
                      className="rounded-xl border border-cyan-400/15 bg-[#081224]/75 p-4"
                    >
                      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-slate-100">
                            {pub.title}
                          </p>
                          <p className="text-xs text-cyan-300/90">
                            {pub.source_org} • {pub.publication_date}
                          </p>
                        </div>
                        <Badge variant="teal">
                          {PUBLICATION_CATEGORY_LABELS[pub.category]}
                        </Badge>
                      </div>
                      {pub.summary ? (
                        <p className="mt-2 text-xs leading-relaxed text-slate-300">
                          {pub.summary}
                        </p>
                      ) : null}
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <a
                          href={pub.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:underline"
                        >
                          Open original source
                          <ExternalLink className="size-3" aria-hidden="true" />
                        </a>
                        {canEdit ? (
                          demoSession ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              onClick={() =>
                                deleteDemoPublicationInStorage(
                                  demoSession,
                                  pub.id,
                                )
                              }
                              className="text-red-300 hover:text-red-200"
                            >
                              <Trash2 className="size-3" aria-hidden="true" />
                              Remove
                            </Button>
                          ) : (
                            <form
                              action={async (fd) => {
                                await deletePublicationAction(
                                  INITIAL_ACTION_STATE,
                                  fd,
                                );
                              }}
                            >
                              <input
                                type="hidden"
                                name="publicationId"
                                value={pub.id}
                              />
                              <input
                                type="hidden"
                                name="projectId"
                                value={project.id}
                              />
                              <Button
                                type="submit"
                                variant="ghost"
                                size="xs"
                                className="text-red-300 hover:text-red-200"
                              >
                                <Trash2 className="size-3" aria-hidden="true" />
                                Remove
                              </Button>
                            </form>
                          )
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* TAB 3: AGGREGATE DATA (CSV IMPORT + PREVIEW + VALIDATION + EXPORT) */}
      {activeTab === "aggregate" ? (
        <div className="space-y-6">
          {canEdit ? (
            <Card className="border-cyan-400/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileSpreadsheet
                    className="size-4 text-teal-300"
                    aria-hidden="true"
                  />
                  Import Aggregate Nipah Surveillance CSV
                </CardTitle>
                <CardDescription>
                  Required columns: reporting_period, country, state_or_region,
                  source_reference. Optional numeric counts:
                  published_case_count, published_recovery_count,
                  published_death_count. Patient-identifiable and sequence
                  columns are blocked.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <AuthFeedback
                  status={csvState.status}
                  message={csvState.message}
                />

                {csvFileError ? (
                  <AuthFeedback status="error" message={csvFileError} />
                ) : null}

                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleCsvDrop}
                  className="flex flex-col gap-3 rounded-xl border border-dashed border-cyan-400/30 bg-[#081224]/70 p-3 sm:flex-row sm:items-center"
                >
                  <Label
                    htmlFor="csv-file-upload"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-cyan-400/30 bg-[#081224] px-3.5 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-400/10"
                  >
                    <Upload className="size-3.5" aria-hidden="true" />
                    Choose or drop .csv file
                  </Label>
                  <input
                    id="csv-file-upload"
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleCsvFileUpload}
                    className="sr-only"
                  />
                  <span className="text-xs text-slate-400">
                    Drag and drop a .csv file here, or paste aggregate CSV rows
                    below and run validation before importing.
                  </span>
                </div>

                <form
                  action={demoSession ? undefined : csvServerAction}
                  onSubmit={demoSession ? handleDemoImportCsv : undefined}
                  className="space-y-4"
                >
                  <input type="hidden" name="projectId" value={project.id} />
                  <textarea
                    name="csvText"
                    rows={5}
                    aria-label="Aggregate surveillance CSV content"
                    value={csvText}
                    onChange={(e) => {
                      setCsvText(e.target.value);
                      setCsvPreviewReport(null);
                    }}
                    placeholder={`reporting_period,country,state_or_region,published_case_count,published_recovery_count,published_death_count,source_reference\n2023-09,India,Kerala,6,4,2,WHO 2023-DON490`}
                    className="w-full rounded-xl border border-input bg-[#081224]/90 p-3 font-mono text-xs text-slate-100"
                  />

                  <div className="flex flex-wrap items-center gap-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleValidateCsvClick}
                      disabled={!csvText.trim()}
                    >
                      Validate &amp; Preview CSV
                    </Button>
                    <Button
                      type="submit"
                      disabled={
                        csvPending ||
                        !csvPreviewReport ||
                        !csvPreviewReport.valid
                      }
                      className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300"
                    >
                      {csvPending ? (
                        <Loader2
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : null}
                      Save Validated Records
                    </Button>
                  </div>
                </form>

                {/* Pre-Import Validation Report */}
                {csvPreviewReport ? (
                  <div className="space-y-3 rounded-xl border border-cyan-400/20 bg-[#081224]/85 p-4 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      {csvPreviewReport.valid ? (
                        <Badge variant="teal">
                          <CheckCircle2 className="size-3" aria-hidden="true" />
                          Ready to import ({csvPreviewReport.validRows.length}{" "}
                          row(s))
                        </Badge>
                      ) : (
                        <Badge variant="destructive">
                          <AlertCircle className="size-3" aria-hidden="true" />
                          Validation blocked ({csvPreviewReport.errors.length}{" "}
                          error(s))
                        </Badge>
                      )}
                      <span className="text-slate-400">
                        Total rows: {csvPreviewReport.totalRows} • Missing
                        counts preserved as null:{" "}
                        {csvPreviewReport.missingNumericValueCount} • Duplicates:{" "}
                        {csvPreviewReport.duplicateCount}
                      </span>
                    </div>

                    {csvPreviewReport.errors.length > 0 ? (
                      <ul className="space-y-1 text-red-200">
                        {csvPreviewReport.errors.map((err, idx) => (
                          <li key={`${err.rowNumber}-${err.field}-${idx}`}>
                            Row {err.rowNumber} ({err.field}): {err.message}
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    {csvPreviewReport.warnings.length > 0 ? (
                      <ul className="space-y-1 text-amber-200">
                        {csvPreviewReport.warnings.map((warn, idx) => (
                          <li key={`${warn.rowNumber}-${idx}`}>
                            Row {warn.rowNumber}: {warn.message}
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    {csvPreviewReport.validRows.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[520px] text-left text-[11px]">
                          <thead>
                            <tr className="border-b border-cyan-400/15 text-slate-400">
                              <th className="py-1.5 pr-2">Period</th>
                              <th className="py-1.5 pr-2">Country</th>
                              <th className="py-1.5 pr-2">Region</th>
                              <th className="py-1.5 pr-2">Cases</th>
                              <th className="py-1.5 pr-2">Recoveries</th>
                              <th className="py-1.5 pr-2">Deaths</th>
                              <th className="py-1.5">Source</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-cyan-400/10">
                            {csvPreviewReport.validRows
                              .slice(0, 8)
                              .map((row, idx) => (
                                <tr key={idx}>
                                  <td className="py-1.5 pr-2 font-mono">
                                    {row.reporting_period}
                                  </td>
                                  <td className="py-1.5 pr-2">{row.country}</td>
                                  <td className="py-1.5 pr-2">
                                    {row.state_or_region}
                                  </td>
                                  <td className="py-1.5 pr-2 font-mono">
                                    {row.published_case_count ?? "Missing"}
                                  </td>
                                  <td className="py-1.5 pr-2 font-mono">
                                    {row.published_recovery_count ?? "Missing"}
                                  </td>
                                  <td className="py-1.5 pr-2 font-mono">
                                    {row.published_death_count ?? "Missing"}
                                  </td>
                                  <td className="py-1.5">
                                    {row.source_reference}
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          <Card className="border-cyan-400/15">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">
                  Imported Aggregate Surveillance ({filteredSurveillance.length})
                </CardTitle>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  aria-label="Filter aggregate records"
                  value={survSearch}
                  onChange={(e) => setSurvSearch(e.target.value)}
                  placeholder="Filter region, period, source..."
                  className="h-9 w-full sm:w-56"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={exportSurveillanceCsv}
                  disabled={filteredSurveillance.length === 0}
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  Export CSV
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {filteredSurveillance.length === 0 ? (
                <div className="rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-6 text-center text-xs text-slate-400">
                  No aggregate surveillance records imported for this project yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[580px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-cyan-400/15 text-slate-400">
                        <th className="pb-2 pr-3">Period</th>
                        <th className="pb-2 pr-3">Country</th>
                        <th className="pb-2 pr-3">State / Region</th>
                        <th className="pb-2 pr-3">Cases</th>
                        <th className="pb-2 pr-3">Recoveries</th>
                        <th className="pb-2 pr-3">Deaths</th>
                        <th className="pb-2">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-cyan-400/10">
                      {filteredSurveillance.map((row) => (
                        <tr key={row.id}>
                          <td className="py-2.5 pr-3 font-mono text-cyan-200">
                            {row.reporting_period}
                          </td>
                          <td className="py-2.5 pr-3">{row.country}</td>
                          <td className="py-2.5 pr-3">{row.state_or_region}</td>
                          <td className="py-2.5 pr-3 font-mono">
                            {row.published_case_count ?? "Unavailable"}
                          </td>
                          <td className="py-2.5 pr-3 font-mono">
                            {row.published_recovery_count ?? "Unavailable"}
                          </td>
                          <td className="py-2.5 pr-3 font-mono">
                            {row.published_death_count ?? "Unavailable"}
                          </td>
                          <td className="py-2.5 text-slate-300">
                            {row.source_reference}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* TAB 4: RESEARCH NOTES */}
      {activeTab === "notes" ? (
        <div className="space-y-6">
          {canEdit ? (
            <Card className="border-cyan-400/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <NotebookPen
                    className="size-4 text-cyan-300"
                    aria-hidden="true"
                  />
                  {editingNote ? "Edit Research Note" : "Add Research Note"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  action={demoSession ? undefined : noteServerAction}
                  onSubmit={demoSession ? handleDemoSaveNote : undefined}
                  className="space-y-4"
                >
                  <input type="hidden" name="projectId" value={project.id} />
                  <input
                    type="hidden"
                    name="noteId"
                    value={editingNote?.id ?? ""}
                  />
                  <AuthFeedback
                    status={noteState.status}
                    message={noteState.message}
                  />

                  <div className="space-y-1.5">
                    <Label htmlFor="note-title">Note title</Label>
                    <Input
                      id="note-title"
                      name="title"
                      key={editingNote?.id ?? "new-note"}
                      defaultValue={editingNote?.title ?? ""}
                      required
                      placeholder="Outbreak surveillance synthesis"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="note-content">Notes</Label>
                    <textarea
                      id="note-content"
                      name="content"
                      rows={4}
                      key={`content-${editingNote?.id ?? "new"}`}
                      defaultValue={editingNote?.content ?? ""}
                      placeholder="Document source observations and methodology..."
                      className="w-full rounded-lg border border-input bg-[#081224]/90 px-3 py-2 text-sm text-foreground"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="submit"
                      disabled={notePending}
                      className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300"
                    >
                      {editingNote ? "Update Note" : "Save Note"}
                    </Button>
                    {editingNote ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setEditingNote(null)}
                      >
                        Cancel edit
                      </Button>
                    ) : null}
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}

          <Card className="border-cyan-400/15">
            <CardHeader>
              <CardTitle className="text-base">
                Project Research Notes ({notes.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {notes.length === 0 ? (
                <div className="rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-6 text-center text-xs text-slate-400">
                  No research notes saved yet.
                </div>
              ) : (
                <ul className="space-y-3">
                  {notes.map((note) => (
                    <li
                      key={note.id}
                      className="rounded-xl border border-cyan-400/15 bg-[#081224]/75 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-medium text-slate-100">
                          {note.title}
                        </h3>
                        <span className="font-mono text-[11px] text-slate-400">
                          {new Date(note.updated_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-300">
                        {note.content}
                      </p>
                      {canEdit ? (
                        <div className="mt-3 flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => setEditingNote(note)}
                          >
                            Edit
                          </Button>
                          {demoSession ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              onClick={() =>
                                deleteDemoResearchNoteInStorage(
                                  demoSession,
                                  note.id,
                                )
                              }
                              className="text-red-300"
                            >
                              Delete
                            </Button>
                          ) : (
                            <form
                              action={async (fd) => {
                                await deleteResearchNoteAction(
                                  INITIAL_ACTION_STATE,
                                  fd,
                                );
                              }}
                            >
                              <input
                                type="hidden"
                                name="noteId"
                                value={note.id}
                              />
                              <input
                                type="hidden"
                                name="projectId"
                                value={project.id}
                              />
                              <Button
                                type="submit"
                                variant="ghost"
                                size="xs"
                                className="text-red-300"
                              >
                                Delete
                              </Button>
                            </form>
                          )}
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* TAB 5: REPORTS */}
      {activeTab === "reports" ? (
        <div className="space-y-6">
          {canEdit ? (
            <Card className="border-cyan-400/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileText className="size-4 text-teal-300" aria-hidden="true" />
                  Create Project Research Report
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  action={demoSession ? undefined : repServerAction}
                  onSubmit={demoSession ? handleDemoCreateReport : undefined}
                  className="space-y-4"
                >
                  <input type="hidden" name="projectId" value={project.id} />
                  <AuthFeedback
                    status={repState.status}
                    message={repState.message}
                  />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="proj-rep-title">Report title</Label>
                      <Input
                        id="proj-rep-title"
                        name="title"
                        required
                        placeholder="Kerala 2023 Aggregate Synthesis"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="proj-rep-type">Report type</Label>
                      <select
                        id="proj-rep-type"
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
                      <Label htmlFor="proj-rep-visibility">Visibility</Label>
                      <select
                        id="proj-rep-visibility"
                        name="visibility"
                        defaultValue="project"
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
                    <Label htmlFor="proj-rep-summary">Executive summary</Label>
                    <textarea
                      id="proj-rep-summary"
                      name="summary"
                      rows={4}
                      required
                      placeholder="Summarize verified aggregate evidence and limitations..."
                      className="w-full rounded-lg border border-input bg-[#081224]/90 px-3 py-2 text-sm text-foreground"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={repPending}
                    className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300"
                  >
                    Save Report
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : null}

          <Card className="border-cyan-400/15">
            <CardHeader>
              <CardTitle className="text-base">
                Authorised Project Reports ({reports.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {reports.length === 0 ? (
                <div className="rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-6 text-center text-xs text-slate-400">
                  No reports generated for this project yet.
                </div>
              ) : (
                <ul className="space-y-3">
                  {reports.map((report) => (
                    <li
                      key={report.id}
                      className="rounded-xl border border-cyan-400/15 bg-[#081224]/75 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-slate-100">
                          {report.title}
                        </p>
                        <div className="flex items-center gap-2">
                          <Badge variant="teal">{report.visibility}</Badge>
                          {report.is_exportable ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() => exportReportMarkdown(report)}
                            >
                              <Download className="size-3" aria-hidden="true" />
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
        </div>
      ) : null}

      {/* TAB 6: ACTIVITY HISTORY */}
      {activeTab === "history" ? (
        <Card className="border-cyan-400/15">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="size-4 text-cyan-300" aria-hidden="true" />
              Project Activity History ({projectTimeline.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {projectTimeline.length === 0 ? (
              <div className="rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-6 text-center text-xs text-slate-400">
                No project activity recorded yet.
              </div>
            ) : (
              <ol className="space-y-2.5">
                {projectTimeline.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-col justify-between gap-1 rounded-xl border border-cyan-400/10 bg-[#081224]/70 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-medium text-slate-100">{item.title}</p>
                      <p className="text-[11px] text-slate-400">
                        {item.subtitle}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400">
                      {new Date(item.timestamp).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
