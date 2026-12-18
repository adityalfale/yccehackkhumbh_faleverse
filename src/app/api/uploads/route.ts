import { NextResponse } from "next/server";
import { hasPermission } from "@/lib/auth/rbac";
import { getAuthenticatedContext } from "@/lib/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DEFAULT_UPLOAD_LIMITS, UPLOAD_STORAGE_BUCKET } from "@/lib/upload/limits";
import {
  sanitizeRelativePath,
  validateAndInspectUploadFile,
} from "@/lib/upload/validator";
import type { Json, UploadedDocumentRow } from "@/types/database";

export async function GET(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.isDemoMode && ctx.demoSession) {
    return NextResponse.json({
      mode: "demo",
      documents: [],
      total: 0,
    });
  }
  if (!ctx.user || !ctx.profile || !ctx.profile.is_active) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ documents: [], total: 0 });
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();
  const format = searchParams.get("format") ?? "all";
  const status = searchParams.get("status") ?? "all";
  const sort = searchParams.get("sort") ?? "date_desc";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const pageSize = 15;

  const { data, error } = await supabase
    .from("uploaded_documents")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let rows = data ?? [];
  if (q) {
    rows = rows.filter(
      (r) =>
        r.file_name.toLowerCase().includes(q) ||
        r.relative_path.toLowerCase().includes(q) ||
        r.folder_name.toLowerCase().includes(q),
    );
  }
  if (format !== "all") {
    rows = rows.filter((r) => r.format === format);
  }
  if (status !== "all") {
    rows = rows.filter(
      (r) => r.upload_status === status || r.validation_status === status,
    );
  }

  rows.sort((a, b) => {
    switch (sort) {
      case "name_asc":
        return a.file_name.localeCompare(b.file_name);
      case "size_desc":
        return b.file_size - a.file_size;
      case "format_asc":
        return a.format.localeCompare(b.format);
      default:
        return Date.parse(b.created_at) - Date.parse(a.created_at);
    }
  });

  const total = rows.length;
  const paged = rows.slice((page - 1) * pageSize, page * pageSize);

  return NextResponse.json({
    mode: "authenticated",
    documents: paged,
    total,
    page,
    pageSize,
  });
}

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.isDemoMode && ctx.demoSession) {
    return NextResponse.json(
      { error: "Demo Mode uploads are stored locally in IndexedDB, never on server." },
      { status: 400 },
    );
  }
  if (!ctx.user || !ctx.profile || !ctx.profile.is_active) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }
  if (!hasPermission(ctx.profile.role, "projects:create")) {
    return NextResponse.json(
      {
        error:
          "Forbidden: only Researchers and Administrators may upload research files.",
      },
      { status: 403 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing uploaded file." }, { status: 400 });
  }

  const rawRelativePath = String(formData.get("relativePath") ?? file.name);
  const folderName = String(formData.get("folderName") ?? "").slice(0, 120);
  const batchId =
    String(formData.get("batchId") ?? `batch-${Date.now()}`).replace(
      /[^a-zA-Z0-9_-]/g,
      "",
    ) || `batch-${Date.now()}`;
  const projectIdRaw = String(formData.get("projectId") ?? "").trim();
  const projectId =
    /^[0-9a-f-]{36}$/i.test(projectIdRaw) ? projectIdRaw : null;

  const pathCheck = sanitizeRelativePath(rawRelativePath, file.name);
  if (!pathCheck.valid) {
    return NextResponse.json(
      { error: pathCheck.reason || "Invalid relative file path." },
      { status: 400 },
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const inspection = await validateAndInspectUploadFile({
    fileName: file.name,
    relativePath: pathCheck.normalized,
    mimeType: file.type,
    bytes,
    limits: DEFAULT_UPLOAD_LIMITS,
  });

  if (
    inspection.format === "unsupported" ||
    inspection.status === "unsupported" ||
    inspection.status === "invalid"
  ) {
    return NextResponse.json(
      {
        error:
          inspection.errors[0] ||
          inspection.warnings[0] ||
          "File failed server validation or is unsupported.",
      },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase Storage client is unavailable." },
      { status: 503 },
    );
  }

  const uniqueSuffix = crypto.randomUUID().slice(0, 8);
  const storagePath = `${ctx.profile.id}/${batchId}/${uniqueSuffix}-${pathCheck.normalized}`;

  const { error: uploadError } = await supabase.storage
    .from(UPLOAD_STORAGE_BUCKET)
    .upload(storagePath, bytes, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      {
        error: `Private storage error (${UPLOAD_STORAGE_BUCKET}): ${uploadError.message}`,
      },
      { status: 500 },
    );
  }

  const { data: insertedDoc, error: insertError } = await supabase
    .from("uploaded_documents")
    .insert({
      owner_id: ctx.profile.id,
      project_id: projectId,
      batch_id: batchId,
      file_name: file.name,
      relative_path: pathCheck.normalized,
      folder_name: folderName,
      format: inspection.format,
      mime_type: file.type || "application/octet-stream",
      file_size: bytes.byteLength,
      sha256_hash: inspection.sha256Hash,
      validation_status: inspection.status,
      validation_summary: {
        errors: inspection.errors,
        warnings: inspection.warnings,
        structureType: inspection.structureType,
        fieldNames: inspection.fieldNames,
        missingValueCount: inspection.missingValueCount,
      } as Json,
      upload_status: "uploaded",
      storage_bucket: UPLOAD_STORAGE_BUCKET,
      storage_path: storagePath,
      preview_excerpt: inspection.previewExcerpt,
      record_count: inspection.recordCount,
      field_count: inspection.fieldCount,
    })
    .select("*")
    .single();

  if (insertError) {
    await supabase.storage
      .from(UPLOAD_STORAGE_BUCKET)
      .remove([storagePath])
      .catch(() => undefined);
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  await supabase.from("activity_logs").insert({
    actor_id: ctx.profile.id,
    action: "upload.document",
    resource_type: "uploaded_documents",
    resource_id: (insertedDoc as UploadedDocumentRow).id,
    metadata: {
      file_name: file.name,
      format: inspection.format,
      file_size: bytes.byteLength,
    },
  });

  return NextResponse.json({ document: insertedDoc }, { status: 201 });
}
