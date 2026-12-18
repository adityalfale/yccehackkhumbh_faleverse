"use client";

import { AlertTriangle, BarChart3, CheckCircle2, Info, Plus } from "lucide-react";
import { useActionState, useMemo, useState, type FormEvent } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  addReportMetricsAction,
  type EvidenceActionState,
} from "@/app/actions/evidence";
import { AuthFeedback } from "@/components/auth/auth-feedback";
import { DashboardShell } from "@/components/layout/dashboard-shell";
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
import { addDemoReportMetricsInStorage } from "@/lib/demo/storage";
import { reportMetricsSchema } from "@/lib/workspace/validation";
import type { UserRole } from "@/types/auth";
import type { ProjectRow, ReportMetricsRow } from "@/types/database";

const INITIAL_STATE: EvidenceActionState = { status: "idle", message: "" };

const METRIC_EXPLANATIONS = [
  {
    name: "AUROC",
    description:
      "Area Under the Receiver Operating Characteristic Curve (0.0–1.0) measuring threshold-independent discrimination reported by a published study.",
  },
  {
    name: "Recall (Sensitivity)",
    description:
      "Proportion of positive reference instances correctly identified in a published evaluation cohort.",
  },
  {
    name: "Precision (PPV)",
    description:
      "Proportion of flagged instances that were true positives in the referenced published evaluation.",
  },
  {
    name: "F1 Score",
    description:
      "Harmonic mean of Precision and Recall reported in the published source document.",
  },
];

function formatMetric(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return "Unavailable";
  }
  return value.toFixed(3);
}

interface EvaluationDashboardViewProps {
  userEmail: string;
  userName?: string | null;
  role: UserRole | null;
  reducedMotion?: boolean;
  initialProjects?: ProjectRow[];
  initialMetrics?: ReportMetricsRow[];
  demoSession?: DemoSession | null;
}

export function EvaluationDashboardView({
  userEmail,
  userName,
  role,
  reducedMotion = false,
  initialProjects = [],
  initialMetrics = [],
  demoSession = null,
}: EvaluationDashboardViewProps) {
  const { workspace } = useDemoWorkspace(demoSession);
  const isDemoMode = Boolean(demoSession);
  const canAuthor = hasPermission(role, "projects:create");

  const projects = isDemoMode ? (workspace?.projects ?? []) : initialProjects;
  const metricsRows = useMemo(
    () => (isDemoMode ? (workspace?.reportMetrics ?? []) : initialMetrics),
    [isDemoMode, workspace?.reportMetrics, initialMetrics],
  );
  const displayName = isDemoMode
    ? workspace?.fullName || demoSession?.fullName || userEmail
    : userName;

  const [showImportForm, setShowImportForm] = useState(false);
  const [serverState, formAction, isPending] = useActionState(
    addReportMetricsAction,
    INITIAL_STATE,
  );
  const [demoState, setDemoState] =
    useState<EvidenceActionState>(INITIAL_STATE);

  const comparableMetrics = useMemo(() => {
    const published = metricsRows.filter(
      (r) =>
        r.verification_status === "published_result" &&
        (r.auroc !== null ||
          r.recall !== null ||
          r.precision_score !== null ||
          r.f1_score !== null),
    );
    if (published.length < 2) {
      return [];
    }
    return published.map((r) => ({
      title: r.report_title.slice(0, 26),
      auroc: r.auroc,
      recall: r.recall,
      precision: r.precision_score,
      f1: r.f1_score,
    }));
  }, [metricsRows]);

  function handleDemoSubmit(event: FormEvent<HTMLFormElement>) {
    if (!demoSession) return;
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const parseOptFloat = (k: string) => {
      const v = String(fd.get(k) ?? "").trim();
      if (!v) return null;
      const n = Number(v);
      return Number.isFinite(n) ? n : Number.NaN;
    };
    const parseOptInt = (k: string) => {
      const v = String(fd.get(k) ?? "").trim();
      if (!v) return null;
      return /^\d+$/.test(v) ? Number.parseInt(v, 10) : Number.NaN;
    };

    const parsed = reportMetricsSchema.safeParse({
      projectId: String(fd.get("projectId") ?? ""),
      reportTitle: String(fd.get("reportTitle") ?? ""),
      auroc: parseOptFloat("auroc"),
      recall: parseOptFloat("recall"),
      precisionScore: parseOptFloat("precisionScore"),
      f1Score: parseOptFloat("f1Score"),
      reportedBaseline: String(fd.get("reportedBaseline") ?? "") || "Unavailable",
      evaluationPeriod: String(fd.get("evaluationPeriod") ?? "") || "Unavailable",
      sampleCount: parseOptInt("sampleCount"),
      publicationSource: String(fd.get("publicationSource") ?? ""),
      evaluationMethod: String(fd.get("evaluationMethod") ?? "") || "Unavailable",
      evaluationDate: String(fd.get("evaluationDate") ?? "") || "Unavailable",
      trainingPeriod: String(fd.get("trainingPeriod") ?? "") || "Unavailable",
      sourceCitation: String(fd.get("sourceCitation") ?? ""),
      limitations: String(fd.get("limitations") ?? ""),
      verificationStatus:
        (String(fd.get("verificationStatus") ?? "") as
          | "published_result"
          | "unavailable_evaluation") || "published_result",
    });

    if (!parsed.success) {
      setDemoState({
        status: "error",
        message: "Please verify metric values (0.0–1.0) and source citation.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    addDemoReportMetricsInStorage(demoSession, parsed.data);
    event.currentTarget.reset();
    setDemoState({
      status: "success",
      message: `Saved evaluation summary "${parsed.data.reportTitle}".`,
    });
  }

  const formState = isDemoMode ? demoState : serverState;

  return (
    <DashboardShell
      pageTitle="Evaluation Dashboard"
      pageSubtitle="Transparent review of published aggregate evaluation metrics and software test standing"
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
      {/* Explicit Provenance Distinction */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-cyan-400/20">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm text-cyan-200">
              <BarChart3 className="size-4" aria-hidden="true" />
              Published Results
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs leading-relaxed text-slate-300">
            Displays only AUROC, Recall, Precision, F1, baseline, and sample
            counts explicitly imported from verified source publications (
            {metricsRows.length} imported).
          </CardContent>
        </Card>

        <Card className="border-teal-400/20">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm text-teal-200">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              Application Software Tests
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs leading-relaxed text-slate-300">
            BioScope validates authentication, RBAC, CSV parsing, and UI logic
            via ESLint, TypeScript, Vitest, and Next.js production builds (see
            EVAL_REPORT.md).
          </CardContent>
        </Card>

        <Card className="border-amber-400/25">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm text-amber-200">
              <AlertTriangle className="size-4" aria-hidden="true" />
              Unavailable Scientific Evaluation
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs leading-relaxed text-slate-300">
            BioScope has <strong>not</strong> trained any ML/diagnostic model on
            Nipah data. Unsupplied metrics are marked Unavailable.
          </CardContent>
        </Card>
      </div>

      {/* Educational Metric Explanations */}
      <Card className="border-cyan-400/15">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Info className="size-4 text-cyan-300" aria-hidden="true" />
            Evaluation Metric Reference
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {METRIC_EXPLANATIONS.map((m) => (
            <div
              key={m.name}
              className="rounded-xl border border-cyan-400/10 bg-[#081224]/70 p-3 text-xs"
            >
              <p className="font-mono font-semibold text-cyan-200">{m.name}</p>
              <p className="mt-1 leading-relaxed text-slate-300">
                {m.description}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Import Form */}
      {canAuthor ? (
        <div className="space-y-4">
          <Button
            type="button"
            onClick={() => setShowImportForm((prev) => !prev)}
            className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300"
          >
            <Plus className="size-4" aria-hidden="true" />
            {showImportForm
              ? "Hide Published Metrics Form"
              : "Record Published Evaluation Summary"}
          </Button>

          {showImportForm ? (
            <Card className="border-cyan-400/25">
              <CardHeader>
                <CardTitle className="text-base">
                  Import Verified Published Aggregate Evaluation Metrics
                </CardTitle>
                <CardDescription>
                  Leave any metric blank if unavailable in the source report—do
                  not enter estimates.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  action={isDemoMode ? undefined : formAction}
                  onSubmit={isDemoMode ? handleDemoSubmit : undefined}
                  className="space-y-4"
                  noValidate
                >
                  <AuthFeedback
                    status={formState.status}
                    message={formState.message}
                  />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="eval-title">Evaluation report title</Label>
                      <Input id="eval-title" name="reportTitle" required />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="eval-source">Publication source</Label>
                      <Input
                        id="eval-source"
                        name="publicationSource"
                        required
                        placeholder="Peer-reviewed citation or agency report"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="eval-auroc">AUROC (0.0–1.0)</Label>
                      <Input
                        id="eval-auroc"
                        name="auroc"
                        type="number"
                        step="0.001"
                        min="0"
                        max="1"
                        placeholder="Leave blank if unavailable"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="eval-recall">Recall (0.0–1.0)</Label>
                      <Input
                        id="eval-recall"
                        name="recall"
                        type="number"
                        step="0.001"
                        min="0"
                        max="1"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="eval-precision">Precision (0.0–1.0)</Label>
                      <Input
                        id="eval-precision"
                        name="precisionScore"
                        type="number"
                        step="0.001"
                        min="0"
                        max="1"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="eval-f1">F1 Score (0.0–1.0)</Label>
                      <Input
                        id="eval-f1"
                        name="f1Score"
                        type="number"
                        step="0.001"
                        min="0"
                        max="1"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="eval-baseline">Reported baseline</Label>
                      <Input
                        id="eval-baseline"
                        name="reportedBaseline"
                        placeholder="Unavailable"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="eval-period">Evaluation period</Label>
                      <Input
                        id="eval-period"
                        name="evaluationPeriod"
                        placeholder="2018–2023 or Unavailable"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="eval-samples">Sample count</Label>
                      <Input
                        id="eval-samples"
                        name="sampleCount"
                        type="number"
                        min="0"
                        placeholder="Leave blank if unavailable"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="eval-method">Evaluation method</Label>
                      <Input
                        id="eval-method"
                        name="evaluationMethod"
                        placeholder="Cross-validation / held-out cohort / Unavailable"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="eval-date">Evaluation date</Label>
                      <Input
                        id="eval-date"
                        name="evaluationDate"
                        placeholder="2024 or Unavailable"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="eval-training">Published training period</Label>
                      <Input
                        id="eval-training"
                        name="trainingPeriod"
                        placeholder="2001–2018 or Unavailable"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="eval-citation">Source citation / DOI</Label>
                      <Input
                        id="eval-citation"
                        name="sourceCitation"
                        placeholder="Full citation or DOI"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="eval-project">Linked project</Label>
                      <select
                        id="eval-project"
                        name="projectId"
                        defaultValue=""
                        className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-sm text-foreground"
                      >
                        <option value="">Standalone evaluation record</option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="eval-limits">Known limitations</Label>
                    <textarea
                      id="eval-limits"
                      name="limitations"
                      rows={3}
                      placeholder="Document cohort size, bias, or missing baseline limitations..."
                      className="w-full rounded-lg border border-input bg-[#081224]/90 px-3 py-2 text-sm text-foreground"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={isPending}
                    className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300"
                  >
                    Save Evaluation Record
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : null}
        </div>
      ) : null}

      {/* Comparable Chart (only when >=2 comparable published studies exist) */}
      {comparableMetrics.length >= 2 ? (
        <Card className="border-cyan-400/15">
          <CardHeader>
            <CardTitle className="text-base">
              Published Evaluation Comparison
            </CardTitle>
            <CardDescription>
              Rendered strictly from imported published evaluation records.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height={245} minWidth={0}>
                <BarChart data={comparableMetrics}>
                  <CartesianGrid
                    stroke="rgba(56, 189, 248, 0.12)"
                    strokeDasharray="3 3"
                  />
                  <XAxis dataKey="title" stroke="#8aa3c2" fontSize={11} />
                  <YAxis domain={[0, 1]} stroke="#8aa3c2" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0b172c",
                      border: "1px solid rgba(34, 211, 238, 0.28)",
                      borderRadius: "10px",
                      fontSize: "12px",
                    }}
                  />
                  <Legend />
                  <Bar dataKey="auroc" name="AUROC" fill="#22d3ee" />
                  <Bar dataKey="recall" name="Recall" fill="#14b8a6" />
                  <Bar dataKey="precision" name="Precision" fill="#38bdf8" />
                  <Bar dataKey="f1" name="F1 Score" fill="#2dd4bf" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Imported Evaluation Records */}
      <Card className="border-cyan-400/15">
        <CardHeader>
          <CardTitle className="text-base">
            Imported Published Evaluation Summaries ({metricsRows.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {metricsRows.length === 0 ? (
            <div className="rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-8 text-center">
              <p className="text-sm font-medium text-slate-200">
                No published evaluation metrics imported yet
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Scientific model evaluation is unavailable until verified source
                reports are recorded above.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead>
                  <tr className="border-b border-cyan-400/15 text-slate-400">
                    <th className="pb-2 pr-3">Title &amp; Source</th>
                    <th className="pb-2 pr-3">AUROC</th>
                    <th className="pb-2 pr-3">Recall</th>
                    <th className="pb-2 pr-3">Precision</th>
                    <th className="pb-2 pr-3">F1</th>
                    <th className="pb-2 pr-3">Baseline</th>
                    <th className="pb-2 pr-3">Period</th>
                    <th className="pb-2">Samples</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cyan-400/10">
                  {metricsRows.map((row) => (
                    <tr key={row.id}>
                      <td className="py-3 pr-3">
                        <p className="font-medium text-slate-100">
                          {row.report_title}
                        </p>
                        <p className="text-[11px] text-cyan-300/90">
                          {row.publication_source}
                        </p>
                        {row.evaluation_method || row.evaluation_date || row.training_period ? (
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            Method: {row.evaluation_method || "Unavailable"} • Training:{" "}
                            {row.training_period || "Unavailable"} • Date:{" "}
                            {row.evaluation_date || "Unavailable"}
                          </p>
                        ) : null}
                        {row.limitations ? (
                          <p className="mt-1 text-[11px] text-slate-400">
                            Limitations: {row.limitations}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-3 pr-3 font-mono">
                        {formatMetric(row.auroc)}
                      </td>
                      <td className="py-3 pr-3 font-mono">
                        {formatMetric(row.recall)}
                      </td>
                      <td className="py-3 pr-3 font-mono">
                        {formatMetric(row.precision_score)}
                      </td>
                      <td className="py-3 pr-3 font-mono">
                        {formatMetric(row.f1_score)}
                      </td>
                      <td className="py-3 pr-3">{row.reported_baseline}</td>
                      <td className="py-3 pr-3 font-mono">
                        {row.evaluation_period}
                      </td>
                      <td className="py-3 font-mono">
                        {row.sample_count ?? "Unavailable"}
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
