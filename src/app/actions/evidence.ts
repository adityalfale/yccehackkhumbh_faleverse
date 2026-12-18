"use server";

import { revalidatePath } from "next/cache";
import { hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { validateAggregateSurveillanceCsv } from "@/lib/workspace/csv-surveillance";
import {
  createDatasetMetadataSchema,
  createPublicationSchema,
  createReportSchema,
  reportMetricsSchema,
  researchNoteSchema,
  updateReportSchema,
} from "@/lib/workspace/validation";

export interface EvidenceActionState {
  status: "idle" | "error" | "success";
  message: string;
  fieldErrors?: Record<string, string[]>;
}

function str(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function nullableFloat(formData: FormData, key: string): number | null {
  const raw = str(formData, key).trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : Number.NaN;
}

function nullableInt(formData: FormData, key: string): number | null {
  const raw = str(formData, key).trim();
  if (!raw) return null;
  if (!/^\d+$/.test(raw)) return Number.NaN;
  return Number.parseInt(raw, 10);
}

async function resolveActor() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      error: "Supabase is not configured for this environment.",
      supabase: null,
      userId: null,
      role: null,
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return {
      error: "Authentication required.",
      supabase: null,
      userId: null,
      role: null,
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile || !profile.is_active) {
    return {
      error: "An active BioScope profile is required.",
      supabase: null,
      userId: null,
      role: null,
    };
  }

  return {
    error: null,
    supabase,
    userId: user.id,
    role: profile.role,
  };
}

function revalidateWorkspacePaths(projectId?: string | null) {
  revalidatePath("/dashboard");
  revalidatePath("/workspace");
  revalidatePath("/knowledge");
  revalidatePath("/datasets");
  revalidatePath("/surveillance");
  revalidatePath("/evaluation");
  revalidatePath("/reports");
  revalidatePath("/history");
  if (projectId) {
    revalidatePath(`/projects/${projectId}`);
  }
}

export async function addPublicationAction(
  _prevState: EvidenceActionState,
  formData: FormData,
): Promise<EvidenceActionState> {
  const parsed = createPublicationSchema.safeParse({
    projectId: str(formData, "projectId"),
    title: str(formData, "title"),
    sourceOrg: str(formData, "sourceOrg"),
    publicationDate: str(formData, "publicationDate") || "Unavailable",
    sourceUrl: str(formData, "sourceUrl"),
    summary: str(formData, "summary"),
    category: str(formData, "category") || "published_literature",
    lastReviewedDate: str(formData, "lastReviewedDate") || "Unavailable",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please review the publication fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const actor = await resolveActor();
  if (actor.error || !actor.supabase || !actor.userId || !actor.role) {
    return { status: "error", message: actor.error ?? "Authentication required." };
  }

  if (!hasPermission(actor.role, "projects:create")) {
    return {
      status: "error",
      message: "Forbidden: only Researchers and Administrators can save publications.",
    };
  }

  const projectId = parsed.data.projectId || null;
  const { error } = await actor.supabase.from("publications").insert({
    owner_id: actor.userId,
    project_id: projectId,
    title: parsed.data.title,
    source_org: parsed.data.sourceOrg,
    publication_date: parsed.data.publicationDate,
    source_url: parsed.data.sourceUrl,
    summary: parsed.data.summary,
    category: parsed.data.category,
    last_reviewed_date: parsed.data.lastReviewedDate,
  });

  if (error) {
    return { status: "error", message: error.message };
  }

  revalidateWorkspacePaths(projectId);
  return { status: "success", message: `Saved publication "${parsed.data.title}".` };
}

export async function deletePublicationAction(
  _prevState: EvidenceActionState,
  formData: FormData,
): Promise<EvidenceActionState> {
  const publicationId = str(formData, "publicationId");
  const projectId = str(formData, "projectId") || null;
  if (!publicationId) {
    return { status: "error", message: "Missing publication identifier." };
  }

  const actor = await resolveActor();
  if (actor.error || !actor.supabase) {
    return { status: "error", message: actor.error ?? "Authentication required." };
  }

  const { error } = await actor.supabase
    .from("publications")
    .delete()
    .eq("id", publicationId);

  if (error) {
    return { status: "error", message: error.message };
  }

  revalidateWorkspacePaths(projectId);
  return { status: "success", message: "Publication removed." };
}

export async function addDatasetMetadataAction(
  _prevState: EvidenceActionState,
  formData: FormData,
): Promise<EvidenceActionState> {
  const parsed = createDatasetMetadataSchema.safeParse({
    projectId: str(formData, "projectId"),
    datasetName: str(formData, "datasetName"),
    publishingOrg: str(formData, "publishingOrg"),
    category: str(formData, "category") || "published_literature",
    description: str(formData, "description"),
    publicationDate: str(formData, "publicationDate") || "Unavailable",
    version: str(formData, "version") || "Unavailable",
    citation: str(formData, "citation"),
    licence: str(formData, "licence") || "Unavailable",
    sourceReference: str(formData, "sourceReference"),
    verificationStatus: str(formData, "verificationStatus") || "available_reference",
    lastUpdatedDate: str(formData, "lastUpdatedDate") || "Unavailable",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please review dataset metadata fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const actor = await resolveActor();
  if (actor.error || !actor.supabase || !actor.userId || !actor.role) {
    return { status: "error", message: actor.error ?? "Authentication required." };
  }

  if (!hasPermission(actor.role, "projects:create")) {
    return {
      status: "error",
      message: "Forbidden: only Researchers and Administrators can register dataset metadata.",
    };
  }

  const projectId = parsed.data.projectId || null;
  const { error } = await actor.supabase.from("dataset_metadata").insert({
    owner_id: actor.userId,
    project_id: projectId,
    dataset_name: parsed.data.datasetName,
    publishing_org: parsed.data.publishingOrg,
    category: parsed.data.category,
    description: parsed.data.description,
    publication_date: parsed.data.publicationDate,
    version: parsed.data.version,
    citation: parsed.data.citation,
    licence: parsed.data.licence,
    source_reference: parsed.data.sourceReference,
    verification_status: parsed.data.verificationStatus,
    last_updated_date: parsed.data.lastUpdatedDate,
  });

  if (error) {
    return { status: "error", message: error.message };
  }

  revalidateWorkspacePaths(projectId);
  return {
    status: "success",
    message: `Dataset metadata "${parsed.data.datasetName}" registered.`,
  };
}

export async function saveResearchNoteAction(
  _prevState: EvidenceActionState,
  formData: FormData,
): Promise<EvidenceActionState> {
  const parsed = researchNoteSchema.safeParse({
    noteId: str(formData, "noteId"),
    projectId: str(formData, "projectId"),
    title: str(formData, "title"),
    content: str(formData, "content"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please review the research note fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const actor = await resolveActor();
  if (actor.error || !actor.supabase || !actor.userId || !actor.role) {
    return { status: "error", message: actor.error ?? "Authentication required." };
  }

  if (!hasPermission(actor.role, "projects:create")) {
    return {
      status: "error",
      message: "Forbidden: only Researchers and Administrators can edit research notes.",
    };
  }

  if (parsed.data.noteId) {
    const { error } = await actor.supabase
      .from("research_notes")
      .update({ title: parsed.data.title, content: parsed.data.content })
      .eq("id", parsed.data.noteId);
    if (error) {
      return { status: "error", message: error.message };
    }
  } else {
    const { error } = await actor.supabase.from("research_notes").insert({
      project_id: parsed.data.projectId,
      author_id: actor.userId,
      title: parsed.data.title,
      content: parsed.data.content,
    });
    if (error) {
      return { status: "error", message: error.message };
    }
  }

  revalidateWorkspacePaths(parsed.data.projectId);
  return { status: "success", message: "Research note saved." };
}

export async function deleteResearchNoteAction(
  _prevState: EvidenceActionState,
  formData: FormData,
): Promise<EvidenceActionState> {
  const noteId = str(formData, "noteId");
  const projectId = str(formData, "projectId");
  if (!noteId) {
    return { status: "error", message: "Missing note identifier." };
  }

  const actor = await resolveActor();
  if (actor.error || !actor.supabase) {
    return { status: "error", message: actor.error ?? "Authentication required." };
  }

  const { error } = await actor.supabase
    .from("research_notes")
    .delete()
    .eq("id", noteId);

  if (error) {
    return { status: "error", message: error.message };
  }

  revalidateWorkspacePaths(projectId);
  return { status: "success", message: "Research note deleted." };
}

export async function importAggregateSurveillanceAction(
  _prevState: EvidenceActionState,
  formData: FormData,
): Promise<EvidenceActionState> {
  const projectId = str(formData, "projectId");
  const csvText = str(formData, "csvText");
  if (!projectId) {
    return { status: "error", message: "Project identifier is required." };
  }

  const validation = validateAggregateSurveillanceCsv(csvText);
  if (!validation.valid) {
    return {
      status: "error",
      message:
        validation.errors[0]?.message ??
        "Aggregate CSV failed validation. Fix errors before importing.",
    };
  }

  const actor = await resolveActor();
  if (actor.error || !actor.supabase || !actor.userId || !actor.role) {
    return { status: "error", message: actor.error ?? "Authentication required." };
  }

  if (!hasPermission(actor.role, "projects:create")) {
    return {
      status: "error",
      message: "Forbidden: only Researchers and Administrators can import aggregate data.",
    };
  }

  const batchId = `batch-${Date.now()}`;
  const payload = validation.validRows.map((row) => ({
    project_id: projectId,
    owner_id: actor.userId,
    reporting_period: row.reporting_period,
    country: row.country,
    state_or_region: row.state_or_region,
    published_case_count: row.published_case_count,
    published_recovery_count: row.published_recovery_count,
    published_death_count: row.published_death_count,
    source_reference: row.source_reference,
    import_batch_id: batchId,
  }));

  const { error } = await actor.supabase
    .from("aggregate_surveillance")
    .insert(payload);

  if (error) {
    return { status: "error", message: error.message };
  }

  revalidateWorkspacePaths(projectId);
  return {
    status: "success",
    message: `Imported ${payload.length} aggregate surveillance record(s).`,
  };
}

export async function addReportMetricsAction(
  _prevState: EvidenceActionState,
  formData: FormData,
): Promise<EvidenceActionState> {
  const parsed = reportMetricsSchema.safeParse({
    projectId: str(formData, "projectId"),
    reportTitle: str(formData, "reportTitle"),
    auroc: nullableFloat(formData, "auroc"),
    recall: nullableFloat(formData, "recall"),
    precisionScore: nullableFloat(formData, "precisionScore"),
    f1Score: nullableFloat(formData, "f1Score"),
    reportedBaseline: str(formData, "reportedBaseline") || "Unavailable",
    evaluationPeriod: str(formData, "evaluationPeriod") || "Unavailable",
    sampleCount: nullableInt(formData, "sampleCount"),
    publicationSource: str(formData, "publicationSource"),
    evaluationMethod: str(formData, "evaluationMethod") || "Unavailable",
    evaluationDate: str(formData, "evaluationDate") || "Unavailable",
    trainingPeriod: str(formData, "trainingPeriod") || "Unavailable",
    sourceCitation: str(formData, "sourceCitation") || "",
    limitations: str(formData, "limitations"),
    verificationStatus:
      (str(formData, "verificationStatus") as
        | "published_result"
        | "unavailable_evaluation") || "published_result",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please verify metric values (0.0–1.0) and required source fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const actor = await resolveActor();
  if (actor.error || !actor.supabase || !actor.userId || !actor.role) {
    return { status: "error", message: actor.error ?? "Authentication required." };
  }

  if (!hasPermission(actor.role, "projects:create")) {
    return {
      status: "error",
      message: "Forbidden: only Researchers and Administrators can record evaluation metrics.",
    };
  }

  const projectId = parsed.data.projectId || null;
  const { error } = await actor.supabase.from("report_metrics").insert({
    owner_id: actor.userId,
    project_id: projectId,
    report_title: parsed.data.reportTitle,
    auroc: parsed.data.auroc,
    recall: parsed.data.recall,
    precision_score: parsed.data.precisionScore,
    f1_score: parsed.data.f1Score,
    reported_baseline: parsed.data.reportedBaseline,
    evaluation_period: parsed.data.evaluationPeriod,
    sample_count: parsed.data.sampleCount,
    publication_source: parsed.data.publicationSource,
    limitations: parsed.data.limitations,
    verification_status: parsed.data.verificationStatus,
  });

  if (error) {
    return { status: "error", message: error.message };
  }

  revalidateWorkspacePaths(projectId);
  return { status: "success", message: "Evaluation metric record saved." };
}

export async function createReportAction(
  _prevState: EvidenceActionState,
  formData: FormData,
): Promise<EvidenceActionState> {
  const isDraft = str(formData, "saveMode") === "draft";
  const parsed = createReportSchema.safeParse({
    projectId: str(formData, "projectId"),
    title: str(formData, "title"),
    summary: str(formData, "summary"),
    reportType: str(formData, "reportType") || "aggregate_summary",
    visibility: str(formData, "visibility") || "project",
    isExportable: str(formData, "isExportable") !== "false",
    isDraft,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please review the report fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const actor = await resolveActor();
  if (actor.error || !actor.supabase || !actor.userId || !actor.role) {
    return { status: "error", message: actor.error ?? "Authentication required." };
  }

  if (!hasPermission(actor.role, "reports:manage_authorized")) {
    return {
      status: "error",
      message: "Forbidden: only Researchers and Administrators can create reports.",
    };
  }

  const { error } = await actor.supabase.from("research_reports").insert({
    project_id: parsed.data.projectId,
    author_id: actor.userId,
    title: parsed.data.title,
    summary: parsed.data.summary,
    report_type: parsed.data.reportType,
    visibility: parsed.data.isDraft ? "private" : parsed.data.visibility,
    is_exportable: parsed.data.isExportable,
    aggregate_metadata: { status: parsed.data.isDraft ? "draft" : "published" },
    published_at: parsed.data.isDraft ? null : new Date().toISOString(),
  });

  if (error) {
    return { status: "error", message: error.message };
  }

  revalidateWorkspacePaths(parsed.data.projectId);
  return {
    status: "success",
    message: parsed.data.isDraft
      ? `Draft "${parsed.data.title}" saved.`
      : `Report "${parsed.data.title}" saved.`,
  };
}

export async function updateReportAction(
  _prevState: EvidenceActionState,
  formData: FormData,
): Promise<EvidenceActionState> {
  const parsed = updateReportSchema.safeParse({
    reportId: str(formData, "reportId"),
    title: str(formData, "title"),
    summary: str(formData, "summary"),
    reportType: str(formData, "reportType") || "aggregate_summary",
    visibility: str(formData, "visibility") || "project",
    saveMode:
      (str(formData, "saveMode") as "publish" | "draft" | "archive") ||
      "publish",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please review the updated report fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const actor = await resolveActor();
  if (actor.error || !actor.supabase || !actor.userId || !actor.role) {
    return { status: "error", message: actor.error ?? "Authentication required." };
  }

  if (!hasPermission(actor.role, "reports:manage_authorized")) {
    return {
      status: "error",
      message: "Forbidden: only Researchers and Administrators can edit reports.",
    };
  }

  const statusTag =
    parsed.data.saveMode === "archive"
      ? "archived"
      : parsed.data.saveMode === "draft"
        ? "draft"
        : "published";

  const { error } = await actor.supabase
    .from("research_reports")
    .update({
      title: parsed.data.title,
      summary: parsed.data.summary,
      report_type: parsed.data.reportType,
      visibility:
        parsed.data.saveMode === "draft" ? "private" : parsed.data.visibility,
      aggregate_metadata: { status: statusTag },
      published_at:
        parsed.data.saveMode === "publish" ? new Date().toISOString() : null,
    })
    .eq("id", parsed.data.reportId);

  if (error) {
    return { status: "error", message: error.message };
  }

  revalidateWorkspacePaths();
  return {
    status: "success",
    message: `Report "${parsed.data.title}" (${statusTag}) updated.`,
  };
}

export async function toggleBookmarkAction(
  _prevState: EvidenceActionState,
  formData: FormData,
): Promise<EvidenceActionState> {
  const resourceType = str(formData, "resourceType") as "publication" | "dataset";
  const resourceKey = str(formData, "resourceKey");
  const title = str(formData, "title");
  const sourceOrg = str(formData, "sourceOrg");
  const sourceUrl = str(formData, "sourceUrl");

  if (!resourceKey || !title || !["publication", "dataset"].includes(resourceType)) {
    return { status: "error", message: "Invalid bookmark payload." };
  }

  const actor = await resolveActor();
  if (actor.error || !actor.supabase || !actor.userId) {
    return { status: "error", message: actor.error ?? "Authentication required." };
  }

  const { data: existing } = await actor.supabase
    .from("bookmarks")
    .select("id")
    .eq("user_id", actor.userId)
    .eq("resource_type", resourceType)
    .eq("resource_key", resourceKey)
    .maybeSingle();

  if (existing) {
    const { error } = await actor.supabase
      .from("bookmarks")
      .delete()
      .eq("id", existing.id);
    if (error) return { status: "error", message: error.message };
    revalidateWorkspacePaths();
    return { status: "success", message: "Bookmark removed." };
  }

  const { error } = await actor.supabase.from("bookmarks").insert({
    user_id: actor.userId,
    resource_type: resourceType,
    resource_key: resourceKey,
    title,
    source_org: sourceOrg,
    source_url: sourceUrl,
  });

  if (error) return { status: "error", message: error.message };
  revalidateWorkspacePaths();
  return { status: "success", message: "Bookmarked." };
}
