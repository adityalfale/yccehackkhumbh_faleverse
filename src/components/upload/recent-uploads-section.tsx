"use client";

import {
  CheckCircle2,
  Clock,
  Database,
  Download,
  Eye,
  FileText,
  UploadCloud,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { DemoSession } from "@/lib/demo/session";
import {
  DEMO_UPLOADS_EVENT,
  type DemoStoredUploadRecord,
  getDemoUploadBlobFromIndexedDb,
  listDemoUploadsFromIndexedDb,
} from "@/lib/upload/indexeddb";
import { formatBytes } from "@/lib/upload/limits";
import type { UploadedDocumentRow } from "@/types/database";

interface DashboardUploadsOverviewProps {
  initialUploadedDocs?: UploadedDocumentRow[];
  registeredDatasetsCount: number;
  generatedReportsCount: number;
  demoSession?: DemoSession | null;
}

/**
 * Renders the updated Dashboard summary KPI cards (Total Uploaded Files, Registered Datasets,
 * Validated Documents, Generated Reports, Last Upload) and Recent Uploads list from real stored records.
 */
export function DashboardUploadsOverview({
  initialUploadedDocs = [],
  registeredDatasetsCount,
  generatedReportsCount,
  demoSession = null,
}: DashboardUploadsOverviewProps) {
  const isDemoMode = Boolean(demoSession);
  const [demoDocs, setDemoDocs] = useState<DemoStoredUploadRecord[]>([]);
  const [previewDoc, setPreviewDoc] = useState<
    UploadedDocumentRow | DemoStoredUploadRecord | null
  >(null);

  useEffect(() => {
    if (!demoSession) return;
    let active = true;
    const sync = () => {
      void listDemoUploadsFromIndexedDb(demoSession)
        .then((rows) => {
          if (active) setDemoDocs(rows);
        })
        .catch(() => undefined);
    };
    sync();
    window.addEventListener(DEMO_UPLOADS_EVENT, sync);
    return () => {
      active = false;
      window.removeEventListener(DEMO_UPLOADS_EVENT, sync);
    };
  }, [demoSession]);

  const docs = isDemoMode ? demoDocs : initialUploadedDocs;
  const validatedCount = docs.filter(
    (d) => d.validation_status === "valid" || d.validation_status === "warning",
  ).length;
  const latestUploadAt = docs[0]?.created_at ?? null;

  async function handleDownload(doc: UploadedDocumentRow) {
    if (isDemoMode && demoSession) {
      const found = await getDemoUploadBlobFromIndexedDb(demoSession, doc.id);
      if (!found) return;
      const url = URL.createObjectURL(
        new Blob([found.bytes], {
          type: doc.mime_type || "application/octet-stream",
        }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.file_name;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    const link = document.createElement("a");
    link.href = `/api/uploads/${encodeURIComponent(doc.id)}?download=1`;
    link.download = doc.file_name;
    link.click();
  }

  return (
    <div className="space-y-4">
      <section
        aria-label="Upload and research document metrics"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
      >
        <Card className="border-cyan-400/15">
          <CardHeader className="pb-1.5">
            <CardTitle className="flex items-center justify-between text-xs font-medium text-slate-300">
              <span>Total Uploaded Files</span>
              <UploadCloud className="size-4 text-cyan-300" aria-hidden="true" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-semibold text-slate-50">
              {docs.length}
            </p>
          </CardContent>
        </Card>

        <Card className="border-cyan-400/15">
          <CardHeader className="pb-1.5">
            <CardTitle className="flex items-center justify-between text-xs font-medium text-slate-300">
              <span>Registered Datasets</span>
              <Database className="size-4 text-teal-300" aria-hidden="true" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-semibold text-slate-50">
              {registeredDatasetsCount}
            </p>
          </CardContent>
        </Card>

        <Card className="border-cyan-400/15">
          <CardHeader className="pb-1.5">
            <CardTitle className="flex items-center justify-between text-xs font-medium text-slate-300">
              <span>Validated Documents</span>
              <CheckCircle2 className="size-4 text-emerald-300" aria-hidden="true" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-semibold text-slate-50">
              {validatedCount}
            </p>
          </CardContent>
        </Card>

        <Card className="border-cyan-400/15">
          <CardHeader className="pb-1.5">
            <CardTitle className="flex items-center justify-between text-xs font-medium text-slate-300">
              <span>Generated Reports</span>
              <FileText className="size-4 text-cyan-300" aria-hidden="true" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-semibold text-slate-50">
              {generatedReportsCount}
            </p>
          </CardContent>
        </Card>

        <Card className="border-cyan-400/15">
          <CardHeader className="pb-1.5">
            <CardTitle className="flex items-center justify-between text-xs font-medium text-slate-300">
              <span>Last Upload</span>
              <Clock className="size-4 text-teal-300" aria-hidden="true" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-xs font-semibold text-slate-50">
              {latestUploadAt
                ? new Date(latestUploadAt).toLocaleString()
                : "No uploads yet"}
            </p>
          </CardContent>
        </Card>
      </section>

      <Card className="border-cyan-400/15">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Recent Uploads</CardTitle>
            <CardDescription>
              Latest validated files saved in{" "}
              {isDemoMode ? "Demo IndexedDB" : "private Supabase Storage"}.
            </CardDescription>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/upload"
              className="text-xs font-medium text-cyan-300 hover:underline"
            >
              Upload Research Data &rarr;
            </Link>
            <Link
              href="/uploads/history"
              className="text-xs font-medium text-teal-300 hover:underline"
            >
              View History &rarr;
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {docs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-6 text-center text-xs text-slate-400">
              No uploaded files recorded yet. Open{" "}
              <Link href="/upload" className="text-cyan-300 hover:underline">
                Upload Research Data
              </Link>{" "}
              to add JSON, CSV, XLSX, PDF, TXT, or Markdown files.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[580px] text-left text-xs">
                <thead>
                  <tr className="border-b border-cyan-400/15 text-slate-400">
                    <th className="pb-2 pr-3">Filename</th>
                    <th className="pb-2 pr-3">Upload Date</th>
                    <th className="pb-2 pr-3">File Size</th>
                    <th className="pb-2 pr-3">Status</th>
                    <th className="pb-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cyan-400/10">
                  {docs.slice(0, 6).map((doc) => (
                    <tr key={doc.id}>
                      <td className="py-2.5 pr-3 font-medium text-slate-100">
                        {doc.file_name}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-slate-400">
                        {new Date(doc.created_at).toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-slate-300">
                        {formatBytes(doc.file_size)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge variant="teal">{doc.upload_status}</Badge>
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setPreviewDoc(doc)}
                          >
                            <Eye className="size-3.5" aria-hidden="true" />
                            Preview
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => void handleDownload(doc)}
                          >
                            <Download className="size-3.5" aria-hidden="true" />
                            Download
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {previewDoc ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Recent upload preview"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-xl rounded-2xl border border-cyan-400/25 bg-[#0F1E32] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-2 border-b border-cyan-400/15 pb-3">
              <div>
                <p className="text-sm font-semibold text-slate-100">
                  {previewDoc.file_name}
                </p>
                <p className="font-mono text-[11px] text-slate-400">
                  {previewDoc.relative_path}
                </p>
              </div>
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                onClick={() => setPreviewDoc(null)}
                aria-label="Close preview"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            </div>
            <pre className="mt-3 max-h-72 overflow-auto rounded-xl border border-cyan-400/15 bg-[#060D1B] p-3 font-mono text-[11px] text-cyan-100">
              <code>
                {("raw_preview" in previewDoc && previewDoc.raw_preview) ||
                  previewDoc.preview_excerpt ||
                  "Stored document ready for download."}
              </code>
            </pre>
          </div>
        </div>
      ) : null}
    </div>
  );
}
