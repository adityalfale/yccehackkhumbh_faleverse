"use client";

import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileCode2,
  FolderClock,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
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
import { useDemoWorkspace } from "@/hooks/use-demo-workspace";
import { hasPermission } from "@/lib/auth/rbac";
import type { DemoSession } from "@/lib/demo/session";
import {
  clearDemoUploadsFromIndexedDb,
  DEMO_UPLOADS_EVENT,
  deleteDemoUploadFromIndexedDb,
  type DemoStoredUploadRecord,
  getDemoUploadBlobFromIndexedDb,
  listDemoUploadsFromIndexedDb,
} from "@/lib/upload/indexeddb";
import { formatBytes } from "@/lib/upload/limits";
import type { UserRole } from "@/types/auth";
import type { UploadedDocumentRow } from "@/types/database";

export interface UploadHistoryViewProps {
  userEmail: string;
  userName?: string | null;
  role: UserRole | null;
  reducedMotion?: boolean;
  initialDocuments?: UploadedDocumentRow[];
  demoSession?: DemoSession | null;
}

const PAGE_SIZE = 10;

export function UploadHistoryView({
  userEmail,
  userName,
  role,
  reducedMotion = false,
  initialDocuments = [],
  demoSession = null,
}: UploadHistoryViewProps) {
  const { workspace } = useDemoWorkspace(demoSession);
  const isDemoMode = Boolean(demoSession);
  const canDeleteOwn = hasPermission(role, "projects:create");
  const displayName = isDemoMode
    ? workspace?.fullName || demoSession?.fullName || userEmail
    : userName;

  const [serverDocs, setServerDocs] =
    useState<UploadedDocumentRow[]>(initialDocuments);
  const [demoDocs, setDemoDocs] = useState<DemoStoredUploadRecord[]>([]);

  const [query, setQuery] = useState("");
  const [formatFilter, setFormatFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "7d" | "30d">(
    "all",
  );
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState<
    "date_desc" | "date_asc" | "name_asc" | "size_desc"
  >("date_desc");
  const [page, setPage] = useState(1);

  const [previewDoc, setPreviewDoc] = useState<
    UploadedDocumentRow | DemoStoredUploadRecord | null
  >(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!demoSession) return;
    let mounted = true;
    const refreshDemo = () => {
      void listDemoUploadsFromIndexedDb(demoSession)
        .then((rows) => {
          if (mounted) setDemoDocs(rows);
        })
        .catch(() => undefined);
    };
    refreshDemo();
    window.addEventListener(DEMO_UPLOADS_EVENT, refreshDemo);
    return () => {
      mounted = false;
      window.removeEventListener(DEMO_UPLOADS_EVENT, refreshDemo);
    };
  }, [demoSession]);

  const activeDocs = useMemo(
    () => (isDemoMode ? demoDocs : serverDocs),
    [isDemoMode, demoDocs, serverDocs],
  );

  const [referenceNowMs, setReferenceNowMs] = useState<number>(() => Date.now());
  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();

    const filtered = activeDocs.filter((doc) => {
      if (formatFilter !== "all" && doc.format !== formatFilter) {
        return false;
      }
      if (
        statusFilter !== "all" &&
        doc.upload_status !== statusFilter &&
        doc.validation_status !== statusFilter
      ) {
        return false;
      }
      if (dateFilter !== "all") {
        const createdMs = Date.parse(doc.created_at);
        if (Number.isFinite(createdMs)) {
          const ageDays = (referenceNowMs - createdMs) / (1000 * 60 * 60 * 24);
          if (dateFilter === "today" && ageDays > 1) return false;
          if (dateFilter === "7d" && ageDays > 7) return false;
          if (dateFilter === "30d" && ageDays > 30) return false;
        }
      }
      if (!q) return true;
      return (
        doc.file_name.toLowerCase().includes(q) ||
        doc.relative_path.toLowerCase().includes(q) ||
        doc.folder_name.toLowerCase().includes(q)
      );
    });

    filtered.sort((a, b) => {
      switch (sortBy) {
        case "date_asc":
          return Date.parse(a.created_at) - Date.parse(b.created_at);
        case "name_asc":
          return a.file_name.localeCompare(b.file_name);
        case "size_desc":
          return b.file_size - a.file_size;
        default:
          return Date.parse(b.created_at) - Date.parse(a.created_at);
      }
    });

    return filtered;
  }, [activeDocs, query, formatFilter, statusFilter, dateFilter, sortBy, referenceNowMs]);

  const totalPages = Math.max(1, Math.ceil(filteredDocs.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedDocs = filteredDocs.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  async function handleDownload(doc: UploadedDocumentRow) {
    if (isDemoMode && demoSession) {
      const result = await getDemoUploadBlobFromIndexedDb(demoSession, doc.id);
      if (!result) {
        setFeedback("Stored demo file bytes were not found in IndexedDB.");
        return;
      }
      const blob = new Blob([result.bytes], {
        type: doc.mime_type || "application/octet-stream",
      });
      const url = URL.createObjectURL(blob);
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

  async function handleDeleteConfirmed(docId: string) {
    if (isDemoMode && demoSession) {
      await deleteDemoUploadFromIndexedDb(demoSession, docId);
      setConfirmDeleteId(null);
      setFeedback("Deleted demo uploaded file from IndexedDB.");
      return;
    }

    const res = await fetch(`/api/uploads/${encodeURIComponent(docId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setServerDocs((prev) => prev.filter((d) => d.id !== docId));
      setFeedback("Deleted uploaded file and private storage object.");
    } else {
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      setFeedback(json.error || "Unable to delete uploaded file.");
    }
    setConfirmDeleteId(null);
  }

  async function handleClearDemoUploads() {
    if (!demoSession) return;
    await clearDemoUploadsFromIndexedDb(demoSession);
    setDemoDocs([]);
    setFeedback("Cleared all Demo Mode IndexedDB uploads.");
  }

  return (
    <DashboardShell
      pageTitle="Upload History"
      pageSubtitle="Inspect, preview, download, and manage validated uploaded datasets and documents"
      userEmail={userEmail}
      userName={displayName}
      role={role}
      reducedMotion={reducedMotion}
      isDemoMode={isDemoMode}
      demoSession={demoSession}
    >
      <Card className="border-cyan-400/20">
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <FolderClock className="size-4 text-cyan-300" aria-hidden="true" />
                Uploaded Research Files ({filteredDocs.length})
              </CardTitle>
              <CardDescription className="text-xs">
                {isDemoMode
                  ? "Persisted across refreshes inside your isolated browser IndexedDB store."
                  : "Stored privately in Supabase Storage with Row Level Security."}
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              {isDemoMode && demoDocs.length > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleClearDemoUploads()}
                >
                  <Trash2 className="size-3.5 text-amber-300" aria-hidden="true" />
                  Clear Demo Data
                </Button>
              ) : null}
              <Link
                href="/upload"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-cyan-400 px-3.5 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Upload Research Data
              </Link>
            </div>
          </div>

          {/* Search, Filters & Sort */}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search uploaded files"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search filenames or folders..."
                className="h-9 w-full rounded-lg border border-cyan-400/20 bg-[#060D1B] pr-2 pl-8 text-xs text-slate-100 placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by format"
              value={formatFilter}
              onChange={(e) => {
                setFormatFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-cyan-400/20 bg-[#060D1B] px-2.5 text-xs text-slate-100"
            >
              <option value="all">All formats</option>
              <option value="json">JSON</option>
              <option value="csv">CSV</option>
              <option value="xlsx">XLSX</option>
              <option value="pdf">PDF</option>
              <option value="txt">TXT</option>
              <option value="markdown">Markdown</option>
            </select>

            <select
              aria-label="Filter by date range"
              value={dateFilter}
              onChange={(e) => {
                setReferenceNowMs(Date.now());
                setDateFilter(
                  e.target.value as "all" | "today" | "7d" | "30d",
                );
                setPage(1);
              }}
              className="h-9 rounded-lg border border-cyan-400/20 bg-[#060D1B] px-2.5 text-xs text-slate-100"
            >
              <option value="all">All dates</option>
              <option value="today">Last 24 hours</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </select>

            <select
              aria-label="Filter by upload status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-cyan-400/20 bg-[#060D1B] px-2.5 text-xs text-slate-100"
            >
              <option value="all">All statuses</option>
              <option value="uploaded">Uploaded</option>
              <option value="valid">Validated (Clean)</option>
              <option value="warning">Validated (Warnings)</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>

            <select
              aria-label="Sort uploads"
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as
                    | "date_desc"
                    | "date_asc"
                    | "name_asc"
                    | "size_desc",
                )
              }
              className="h-9 rounded-lg border border-cyan-400/20 bg-[#060D1B] px-2.5 text-xs text-slate-100"
            >
              <option value="date_desc">Newest first</option>
              <option value="date_asc">Oldest first</option>
              <option value="name_asc">Filename A–Z</option>
              <option value="size_desc">Largest size</option>
            </select>
          </div>

          {feedback ? (
            <p
              role="status"
              className="rounded-lg border border-cyan-400/25 bg-[#081224] px-3 py-2 text-xs text-cyan-100"
            >
              {feedback}
            </p>
          ) : null}
        </CardHeader>

        <CardContent className="space-y-4">
          {pagedDocs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-cyan-400/20 bg-[#060D1B]/60 p-8 text-center text-xs text-slate-400">
              No uploaded files match your filter criteria.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead>
                  <tr className="border-b border-cyan-400/15 text-slate-400">
                    <th className="pb-2.5 pr-3">Filename &amp; Path</th>
                    <th className="pb-2.5 pr-3">Format</th>
                    <th className="pb-2.5 pr-3">Size</th>
                    <th className="pb-2.5 pr-3">Status</th>
                    <th className="pb-2.5 pr-3">Uploaded</th>
                    <th className="pb-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cyan-400/10">
                  {pagedDocs.map((doc) => (
                    <tr key={doc.id}>
                      <td className="py-3 pr-3">
                        <p className="font-medium text-slate-100">
                          {doc.file_name}
                        </p>
                        <p className="font-mono text-[11px] text-slate-400">
                          {doc.relative_path}
                        </p>
                      </td>
                      <td className="py-3 pr-3 font-mono uppercase text-cyan-200">
                        {doc.format}
                      </td>
                      <td className="py-3 pr-3 font-mono text-slate-300">
                        {formatBytes(doc.file_size)}
                      </td>
                      <td className="py-3 pr-3">
                        <Badge
                          variant={
                            doc.validation_status === "warning"
                              ? "amber"
                              : "teal"
                          }
                        >
                          {doc.upload_status} • {doc.validation_status}
                        </Badge>
                      </td>
                      <td className="py-3 pr-3 font-mono text-slate-400">
                        {new Date(doc.created_at).toLocaleString()}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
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
                          {canDeleteOwn ? (
                            confirmDeleteId === doc.id ? (
                              <div className="inline-flex items-center gap-1">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setConfirmDeleteId(null)}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => void handleDeleteConfirmed(doc.id)}
                                >
                                  Confirm delete
                                </Button>
                              </div>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => setConfirmDeleteId(doc.id)}
                                aria-label={`Delete ${doc.file_name}`}
                              >
                                <Trash2 className="size-3.5 text-red-300" aria-hidden="true" />
                              </Button>
                            )
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-cyan-400/15 pt-3 text-xs text-slate-300">
              <span>
                Page {safePage} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Preview Modal */}
      {previewDoc ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Uploaded document preview"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-cyan-400/25 bg-[#0F1E32] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-cyan-400/15 pb-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-50">
                  <FileCode2 className="size-4 text-cyan-300" aria-hidden="true" />
                  {previewDoc.file_name}
                </h2>
                <p className="font-mono text-[11px] text-slate-400">
                  {previewDoc.relative_path} • {formatBytes(previewDoc.file_size)}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setPreviewDoc(null)}
                aria-label="Close document preview"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-cyan-400/15 bg-[#060D1B] p-3">
                <div>
                  <span className="text-slate-400">Format: </span>
                  <span className="font-mono uppercase text-cyan-200">
                    {previewDoc.format}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Records / Fields: </span>
                  <span className="font-mono text-slate-100">
                    {previewDoc.record_count ?? "N/A"} /{" "}
                    {previewDoc.field_count ?? "N/A"}
                  </span>
                </div>
              </div>

              <pre className="max-h-80 overflow-auto rounded-xl border border-cyan-400/15 bg-[#060D1B] p-3 font-mono text-[11px] text-cyan-100">
                <code>
                  {("raw_preview" in previewDoc && previewDoc.raw_preview) ||
                    previewDoc.preview_excerpt ||
                    "Binary or private storage document — click Download to retrieve."}
                </code>
              </pre>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void handleDownload(previewDoc)}
              >
                <Download className="size-3.5" aria-hidden="true" />
                Download
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setPreviewDoc(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </DashboardShell>
  );
}
