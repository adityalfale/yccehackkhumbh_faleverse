import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const uuidSchema = z.string().uuid();

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid document identifier" }, { status: 400 });
  }

  const auth = await getAuthenticatedContext();
  if (!auth.user || !auth.profile || !auth.profile.is_active) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Storage unavailable" }, { status: 503 });
  }

  const { data: doc, error } = await supabase
    .from("uploaded_documents")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !doc) {
    return NextResponse.json({ error: "Document not found or unauthorised" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  if (searchParams.get("download") !== "1") {
    return NextResponse.json({ document: doc });
  }

  const { data: fileBlob, error: dlError } = await supabase.storage
    .from(doc.storage_bucket)
    .download(doc.storage_path);

  if (dlError || !fileBlob) {
    return NextResponse.json(
      { error: dlError?.message ?? "Unable to stream private storage object." },
      { status: 500 },
    );
  }

  const safeName = doc.file_name.replace(/["\r\n]/g, "_");
  return new NextResponse(fileBlob, {
    status: 200,
    headers: {
      "Content-Type": doc.mime_type || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${safeName}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid document identifier" }, { status: 400 });
  }

  const auth = await getAuthenticatedContext();
  if (!auth.user || !auth.profile || !auth.profile.is_active) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Storage unavailable" }, { status: 503 });
  }

  const { data: doc } = await supabase
    .from("uploaded_documents")
    .select("id, owner_id, storage_bucket, storage_path")
    .eq("id", id)
    .maybeSingle();

  if (!doc) {
    return NextResponse.json({ error: "Document not found or unauthorised" }, { status: 404 });
  }

  const { error: storageErr } = await supabase.storage
    .from(doc.storage_bucket)
    .remove([doc.storage_path]);

  if (storageErr) {
    return NextResponse.json({ error: storageErr.message }, { status: 500 });
  }

  const { error: dbErr } = await supabase
    .from("uploaded_documents")
    .delete()
    .eq("id", doc.id);

  if (dbErr) {
    return NextResponse.json({ error: dbErr.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
