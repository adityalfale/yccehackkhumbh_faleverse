"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Database,
  FileCode2,
  FileSpreadsheet,
  FileText,
  FileWarning,
  Folder,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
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
import { checkIndexedDbStorageQuota } from "@/lib/upload/indexeddb";
import {
  DEFAULT_UPLOAD_LIMITS,
  FORMAT_LABELS,
  formatBytes,
  type SupportedUploadFormat,
  type UploadItemProgressStatus,
  type UploadValidationStatus,
} from "@/lib/upload/limits";
import {
  buildFolderTree,
  buildQueuedItemsFromFiles,
  collectFilesFromDataTransfer,
  computeQueueSummary,
  type FolderTreeNode,
  type QueuedUploadItem,
  recomputeQueueValidation,
} from "@/lib/upload/queue";
import {
  type SingleUploadHandle,
  startRealSingleUpload,
} from "@/lib/upload/transport";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/auth";
import type { ProjectRow } from "@/types/database";

const WORKFLOW_STEPS = [
  "Select Files",
  "Review Selection",
  "Validate",
  "Upload",
  "View Results",
] as const;

function getValidationBadgeClasses(
  validationStatus: UploadValidationStatus,
  uploadStatus: UploadItemProgressStatus,
): { label: string; className: string } {
  if (uploadStatus === "uploading") {
    return {
      label: "Processing",
      className: "border-blue-400/40 bg-blue-500/15 text-blue-200",
    };
  }
  switch (validationStatus) {
    case "valid":
      return {
        label: "Valid",
        className: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200",
      };
    case "warning":
      return {
        label: "Warning",
        className: "border-amber-400/45 bg-amber-500/15 text-amber-200",
      };
    case "invalid":
      return {
        label: "Invalid",
        className: "border-red-400/45 bg-red-500/15 text-red-200",
      };
    case "unsupported":
      return {
        label: "Unsupported",
        className: "border-slate-500/40 bg-slate-700/35 text-slate-300",
      };
  }
}

function FormatIcon({
  format,
  className,
}: {
  format: SupportedUploadFormat | "unsupported";
  className?: string;
}) {
  switch (format) {
    case "json":
      return <FileCode2 className={cn("text-cyan-300", className)} aria-hidden="true" />;
    case "csv":
    case "xlsx":
      return <FileSpreadsheet className={cn("text-teal-300", className)} aria-hidden="true" />;
    case "pdf":
    case "txt":
    case "markdown":
      return <FileText className={cn("text-sky-300", className)} aria-hidden="true" />;
    default:
      return <FileWarning className={cn("text-slate-400", className)} aria-hidden="true" />;
  }
}

export interface MultiUploadWorkspaceProps {
  userEmail: string;
  userName?: string | null;
  role: UserRole | null;
  reducedMotion?: boolean;
  initialProjects?: ProjectRow[];
  demoSession?: DemoSession | null;
}

export function MultiUploadWorkspace({
  userEmail,
  userName,
  role,
  reducedMotion = false,
  initialProjects = [],
  demoSession = null,
}: MultiUploadWorkspaceProps) {
  const { workspace } = useDemoWorkspace(demoSession);
  const isDemoMode = Boolean(demoSession);
  const canUpload = hasPermission(role, "projects:create");
  const projects = isDemoMode ? (workspace?.projects ?? []) : initialProjects;
  const displayName = isDemoMode
    ? workspace?.fullName || demoSession?.fullName || userEmail
    : userName;

  const [items, setItems] = useState<QueuedUploadItem[]>([]);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => new Set());
  const [expandedFolderKeys, setExpandedFolderKeys] = useState<Set<string>>(
    () => new Set(),
  );
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [previewTab, setPreviewTab] = useState<"table" | "raw">("table");
  const [treeSearch, setTreeSearch] = useState("");
  const [targetProjectId, setTargetProjectId] = useState<string>("");
  const [dragActive, setDragActive] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [folderPickerSupported, setFolderPickerSupported] = useState(true);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const activeHandlesRef = useRef<Map<string, SingleUploadHandle>>(new Map());

  useEffect(() => {
    const input = folderInputRef.current;
    if (input) {
      input.setAttribute("webkitdirectory", "");
      input.setAttribute("directory", "");
      const supportsDir =
        "webkitdirectory" in input || "webkitRelativePath" in File.prototype;
      setFolderPickerSupported(supportsDir);
    }
  }, []);

  useEffect(() => {
    if (!isDemoMode) return;
    void checkIndexedDbStorageQuota().then((est) => {
      if (!est.supported) {
        setStorageWarning(
          "IndexedDB is unavailable in this browser context. Demo uploads cannot persist across refreshes.",
        );
      } else if (est.warning) {
        setStorageWarning(est.warning);
      }
    });
  }, [isDemoMode]);

  const summary = useMemo(() => computeQueueSummary(items), [items]);
  const folderTree = useMemo(() => buildFolderTree(items), [items]);
  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedItemId) ?? items[0] ?? null,
    [items, selectedItemId],
  );

  const activeStepIndex = useMemo(() => {
    const anyUploaded = items.some((i) => i.uploadStatus === "uploaded");
    if (anyUploaded && !isUploading) return 4;
    if (isUploading) return 3;
    if (items.length > 0 && selectedItem) return 2;
    if (items.length > 0) return 1;
    return 0;
  }, [items, isUploading, selectedItem]);

  const uploadStats = useMemo(() => {
    const eligible = items.filter(
      (i) => i.validationStatus === "valid" || i.validationStatus === "warning",
    );
    const uploadedCount = eligible.filter(
      (i) => i.uploadStatus === "uploaded",
    ).length;
    const failedCount = eligible.filter(
      (i) => i.uploadStatus === "failed",
    ).length;
    const cancelledCount = eligible.filter(
      (i) => i.uploadStatus === "cancelled",
    ).length;
    const totalProgress =
      eligible.length === 0
        ? 0
        : Math.round(
            eligible.reduce((acc, cur) => acc + cur.progressPercent, 0) /
              eligible.length,
          );
    return {
      eligibleCount: eligible.length,
      uploadedCount,
      failedCount,
      cancelledCount,
      overallPercent: totalProgress,
    };
  }, [items]);

  const appendFilesToQueue = useCallback(
    async (
      fileEntries: Array<{ file: File; relativePath?: string }>,
      sourceMode: "files" | "folder",
    ) => {
      if (fileEntries.length === 0) return;

      const updated = await buildQueuedItemsFromFiles({
        files: fileEntries,
        existingItems: items,
        sourceMode,
        limits: DEFAULT_UPLOAD_LIMITS,
      });
      setItems(updated);

      // Expand any newly added root folders automatically
      const tree = buildFolderTree(updated);
      setExpandedFolderKeys((prev) => {
        const next = new Set(prev);
        for (const node of tree) {
          if (node.kind === "folder") {
            next.add(node.key);
            for (const child of node.children) {
              if (child.kind === "folder") next.add(child.key);
            }
          }
        }
        return next;
      });

      if (!selectedItemId && updated.length > 0) {
        setSelectedItemId(updated[0].id);
      }
      setStatusMessage(
        `Added ${fileEntries.length} item${fileEntries.length === 1 ? "" : "s"} to queue (${updated.length} total).`,
      );
    },
    [items, selectedItemId],
  );

  async function handleAddFilesChange(event: ChangeEvent<HTMLInputElement>) {
    const fileList = event.target.files ? Array.from(event.target.files) : [];
    event.target.value = "";
    await appendFilesToQueue(
      fileList.map((file) => ({ file, relativePath: file.name })),
      "files",
    );
  }

  async function handleAddFolderChange(event: ChangeEvent<HTMLInputElement>) {
    const fileList = event.target.files ? Array.from(event.target.files) : [];
    event.target.value = "";
    await appendFilesToQueue(
      fileList.map((file) => ({
        file,
        relativePath:
          (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
          file.name,
      })),
      "folder",
    );
  }

  async function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragActive(false);
    const { files, hasDirectories } = await collectFilesFromDataTransfer(
      event.dataTransfer,
    );
    await appendFilesToQueue(files, hasDirectories ? "folder" : "files");
  }

  function removeItem(itemId: string) {
    activeHandlesRef.current.get(itemId)?.abort();
    activeHandlesRef.current.delete(itemId);
    setItems((prev) =>
      recomputeQueueValidation(
        prev.filter((item) => item.id !== itemId),
        DEFAULT_UPLOAD_LIMITS,
      ),
    );
    setCheckedIds((prev) => {
      const next = new Set(prev);
      next.delete(itemId);
      return next;
    });
    if (selectedItemId === itemId) {
      setSelectedItemId(null);
    }
  }

  function removeFolderGroup(folderId: string) {
    setItems((prev) => {
      for (const item of prev) {
        if (item.folderId === folderId) {
          activeHandlesRef.current.get(item.id)?.abort();
          activeHandlesRef.current.delete(item.id);
        }
      }
      return recomputeQueueValidation(
        prev.filter((item) => item.folderId !== folderId),
        DEFAULT_UPLOAD_LIMITS,
      );
    });
  }

  function removeSelectedChecked() {
    if (checkedIds.size === 0) return;
    for (const id of checkedIds) {
      activeHandlesRef.current.get(id)?.abort();
      activeHandlesRef.current.delete(id);
    }
    setItems((prev) =>
      recomputeQueueValidation(
        prev.filter((i) => !checkedIds.has(i.id)),
        DEFAULT_UPLOAD_LIMITS,
      ),
    );
    setCheckedIds(new Set());
  }

  function clearAllItems() {
    for (const handle of activeHandlesRef.current.values()) {
      handle.abort();
    }
    activeHandlesRef.current.clear();
    setItems([]);
    setCheckedIds(new Set());
    setSelectedItemId(null);
    setConfirmClearOpen(false);
    setStatusMessage("Cleared selection queue.");
  }

  async function uploadSingleQueueItem(item: QueuedUploadItem, batchId: string) {
    setItems((prev) =>
      prev.map((row) =>
        row.id === item.id
          ? {
              ...row,
              uploadStatus: "uploading",
              progressPercent: 1,
              uploadError: null,
            }
          : row,
      ),
    );

    const handle = startRealSingleUpload({
      item,
      batchId,
      projectId: targetProjectId || null,
      demoSession,
      onProgress(percent) {
        setItems((prev) =>
          prev.map((row) =>
            row.id === item.id ? { ...row, progressPercent: percent } : row,
          ),
        );
      },
    });

    activeHandlesRef.current.set(item.id, handle);
    const result = await handle.promise;
    activeHandlesRef.current.delete(item.id);

    setItems((prev) =>
      prev.map((row) =>
        row.id === item.id
          ? {
              ...row,
              uploadStatus: result.status,
              progressPercent:
                result.status === "uploaded" ? 100 : row.progressPercent,
              uploadError: result.error ?? null,
            }
          : row,
      ),
    );
    return result.status;
  }

  function nextBatchId(prefix: string): string {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
    }
    return `${prefix}-${activeHandlesRef.current.size + 1}`;
  }

  async function handleUploadValidatedFiles(retryOnlyFailed = false) {
    if (!canUpload) {
      setStatusMessage(
        "Forbidden: Public Health Analysts have read-only access and cannot upload files.",
      );
      return;
    }

    const targets = items.filter((item) => {
      const validEligible =
        item.validationStatus === "valid" || item.validationStatus === "warning";
      if (!validEligible) return false;
      if (retryOnlyFailed) {
        return (
          item.uploadStatus === "failed" || item.uploadStatus === "cancelled"
        );
      }
      return item.uploadStatus === "pending" || item.uploadStatus === "failed" || item.uploadStatus === "cancelled";
    });

    if (targets.length === 0) {
      setStatusMessage("No pending validated files ready to upload.");
      return;
    }

    const batchId = nextBatchId("batch");
    setIsUploading(true);
    setStatusMessage(`Uploading ${targets.length} validated file(s)...`);

    let succeeded = 0;
    let failed = 0;
    for (const item of targets) {
      const res = await uploadSingleQueueItem(item, batchId);
      if (res === "uploaded") succeeded += 1;
      else if (res === "failed") failed += 1;
    }

    setIsUploading(false);
    setStatusMessage(
      `Upload complete: ${succeeded} uploaded${failed > 0 ? `, ${failed} failed` : ""}. Unsupported/invalid items remained excluded.`,
    );
  }

  function handleCancelSingleUpload(itemId: string) {
    activeHandlesRef.current.get(itemId)?.abort();
  }

  function handleCancelAllUploads() {
    for (const handle of activeHandlesRef.current.values()) {
      handle.abort();
    }
    setIsUploading(false);
    setStatusMessage("Active uploads cancelled.");
  }

  function toggleFolderExpand(key: string) {
    setExpandedFolderKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function renderTreeNodes(nodes: FolderTreeNode[], depth = 0): React.ReactNode {
    const q = treeSearch.trim().toLowerCase();

    return nodes.map((node) => {
      if (node.kind === "folder") {
        const isOpen = expandedFolderKeys.has(node.key);
        const childRendered = renderTreeNodes(node.children, depth + 1);
        const matchesSelf = !q || node.name.toLowerCase().includes(q);
        const hasVisibleChildren = Array.isArray(childRendered)
          ? childRendered.some(Boolean)
          : Boolean(childRendered);
        if (q && !matchesSelf && !hasVisibleChildren) {
          return null;
        }

        return (
          <div key={node.key} style={{ paddingLeft: depth * 12 }} className="space-y-0.5">
            <div className="flex items-center justify-between gap-1 rounded-lg px-2 py-1 text-xs text-slate-200 hover:bg-[#0B1728]">
              <button
                type="button"
                onClick={() => toggleFolderExpand(node.key)}
                className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
              >
                {isOpen ? (
                  <ChevronDown className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                ) : (
                  <ChevronRight className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                )}
                {isOpen ? (
                  <FolderOpen className="size-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
                ) : (
                  <Folder className="size-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
                )}
                <span className="truncate font-medium">{node.name}</span>
              </button>
              <span className="shrink-0 font-mono text-[10px] text-slate-400">
                {node.fileCount}
              </span>
            </div>
            {isOpen ? <div className="space-y-0.5">{childRendered}</div> : null}
          </div>
        );
      }

      if (q && !node.name.toLowerCase().includes(q) && !node.path.toLowerCase().includes(q)) {
        return null;
      }

      const item = items.find((i) => i.id === node.itemId);
      if (!item) return null;
      const isSelected = selectedItem?.id === item.id;

      return (
        <button
          key={node.key}
          type="button"
          onClick={() => setSelectedItemId(item.id)}
          style={{ paddingLeft: depth * 12 + 12 }}
          className={cn(
            "flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors",
            isSelected
              ? "border border-cyan-400/45 bg-cyan-400/12 text-cyan-100"
              : "text-slate-300 hover:bg-[#0B1728]",
          )}
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <FormatIcon format={item.format} className="size-3.5 shrink-0" />
            <span className="truncate">{node.name}</span>
          </span>
          <span className="shrink-0 font-mono text-[10px] text-slate-400">
            {formatBytes(item.fileSize)}
          </span>
        </button>
      );
    });
  }

  return (
    <DashboardShell
      pageTitle="Upload Research Data"
      pageSubtitle="Select multiple research datasets and documents for validation, preview and organisation."
      userEmail={userEmail}
      userName={displayName}
      role={role}
      reducedMotion={reducedMotion}
      isDemoMode={isDemoMode}
      demoSession={demoSession}
    >
      {/* Workflow Stepper */}
      <div
        aria-label="Upload workflow steps"
        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-cyan-400/20 bg-[#0B1728]/90 px-4 py-3 text-xs"
      >
        <div className="flex flex-wrap items-center gap-2">
          {WORKFLOW_STEPS.map((step, idx) => {
            const active = idx === activeStepIndex;
            const done = idx < activeStepIndex;
            return (
              <div key={step} className="flex items-center gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium",
                    active
                      ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-100"
                      : done
                        ? "border-teal-400/40 bg-teal-400/10 text-teal-200"
                        : "border-slate-700 bg-[#060D1B] text-slate-400",
                  )}
                >
                  <span className="font-mono text-[10px]">{idx + 1}.</span>
                  {step}
                </span>
                {idx < WORKFLOW_STEPS.length - 1 ? (
                  <ChevronRight className="size-3.5 text-slate-600" aria-hidden="true" />
                ) : null}
              </div>
            );
          })}
        </div>

        <Link
          href="/uploads/history"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:underline"
        >
          View Upload History &rarr;
        </Link>
      </div>

      {/* Role & Demo Mode Storage Notice */}
      {!canUpload ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-xs text-amber-100"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-300" aria-hidden="true" />
          <span>
            You are signed in as a <strong>Public Health Analyst</strong>. You
            can inspect and validate local selections before review, while file
            uploads to BioScope storage require Researcher or Administrator
            privileges.
          </span>
        </div>
      ) : null}

      {storageWarning ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-100"
        >
          <HardDrive className="mt-0.5 size-4 shrink-0 text-amber-300" aria-hidden="true" />
          <span>{storageWarning}</span>
        </div>
      ) : null}

      {/* Hidden File & Folder Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleAddFilesChange}
        aria-label="Select multiple research files"
        className="sr-only"
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        onChange={handleAddFolderChange}
        aria-label="Select research document folder"
        className="sr-only"
      />

      {/* Top Selection & Drop Area */}
      <Card className="border-cyan-400/25 bg-[#0B1728]/95">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <UploadCloud className="size-5 text-cyan-300" aria-hidden="true" />
                Multi-File &amp; Multi-Folder Selection Queue
              </CardTitle>
              <CardDescription className="text-xs">
                Supports JSON, CSV, XLSX, PDF, TXT, and Markdown. Limits:{" "}
                {Math.round(DEFAULT_UPLOAD_LIMITS.maxFileSizeBytes / (1024 * 1024))}{" "}
                MB/file,{" "}
                {Math.round(DEFAULT_UPLOAD_LIMITS.maxCombinedSizeBytes / (1024 * 1024))}{" "}
                MB total, max {DEFAULT_UPLOAD_LIMITS.maxFileCount} files.
              </CardDescription>
            </div>

            {/* Optional Project Association (never required) */}
            <div className="flex items-center gap-2 text-xs">
              <label htmlFor="upload-optional-project" className="text-slate-400">
                Project (optional):
              </label>
              <select
                id="upload-optional-project"
                value={targetProjectId}
                onChange={(e) => setTargetProjectId(e.target.value)}
                className="h-9 rounded-lg border border-cyan-400/20 bg-[#060D1B] px-2.5 text-xs text-slate-100"
              >
                <option value="">Standalone Workspace Upload</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Drag-and-Drop Zone */}
          <div
            role="region"
            aria-label="Drag and drop research files and folders"
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={cn(
              "flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-8 text-center transition-colors",
              dragActive
                ? "border-cyan-400 bg-cyan-400/10"
                : "border-cyan-400/25 bg-[#060D1B]/75 hover:border-cyan-400/45",
            )}
          >
            <span className="flex size-12 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-400/12 text-cyan-300">
              <UploadCloud className="size-6" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-100">
                Drag and drop multiple files or nested folders here
              </p>
              <p className="max-w-xl text-xs text-slate-400">
                Every selection appends cleanly to your active queue. Unsupported
                items, model checkpoints, and sequence/PII fields remain excluded
                from upload.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
              >
                <Plus className="size-4 text-cyan-300" aria-hidden="true" />
                Add Files
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => folderInputRef.current?.click()}
              >
                <FolderPlus className="size-4 text-teal-300" aria-hidden="true" />
                Add Folder
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={items.length === 0}
                onClick={() => setConfirmClearOpen(true)}
                className="text-slate-300 hover:text-red-200"
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Clear Selection
              </Button>
              <Button
                type="button"
                disabled={
                  !canUpload ||
                  isUploading ||
                  uploadStats.eligibleCount === 0
                }
                onClick={() => void handleUploadValidatedFiles(false)}
                className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300"
              >
                {isUploading ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <UploadCloud className="size-4" aria-hidden="true" />
                )}
                Upload Validated Files
              </Button>
            </div>

            {!folderPickerSupported ? (
              <p className="text-[11px] text-amber-200">
                Mobile/browser notice: Your current browser does not expose
                directory selection; select multiple files individually using
                Add Files.
              </p>
            ) : null}
          </div>

          {confirmClearOpen ? (
            <div
              role="alertdialog"
              aria-label="Confirm clearing upload queue"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-100"
            >
              <span>
                Remove all {items.length} queued file(s) across{" "}
                {summary.foldersSelected} folder(s)?
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmClearOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={clearAllItems}
                >
                  Confirm clear all
                </Button>
              </div>
            </div>
          ) : null}

          {statusMessage ? (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-400/25 bg-[#081224] px-4 py-2.5 text-xs text-cyan-100"
            >
              <span className="flex items-center gap-2">
                <Info className="size-4 text-cyan-300" aria-hidden="true" />
                {statusMessage}
              </span>
              {uploadStats.uploadedCount > 0 ? (
                <Link
                  href="/uploads/history"
                  className="font-semibold text-teal-300 hover:underline"
                >
                  Open Upload History &rarr;
                </Link>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* 6 Summary Cards */}
      <section
        aria-label="Queue summary metrics"
        className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6"
      >
        <Card className="border-cyan-400/15">
          <CardHeader className="pb-1.5">
            <CardTitle className="text-[11px] font-medium text-slate-400">
              Files selected
            </CardTitle>
          </CardHeader>
          <CardContent className="font-mono text-xl font-semibold text-slate-50">
            {summary.filesSelected}
          </CardContent>
        </Card>
        <Card className="border-cyan-400/15">
          <CardHeader className="pb-1.5">
            <CardTitle className="text-[11px] font-medium text-slate-400">
              Folders selected
            </CardTitle>
          </CardHeader>
          <CardContent className="font-mono text-xl font-semibold text-cyan-200">
            {summary.foldersSelected}
          </CardContent>
        </Card>
        <Card className="border-emerald-400/20">
          <CardHeader className="pb-1.5">
            <CardTitle className="text-[11px] font-medium text-slate-400">
              Supported files
            </CardTitle>
          </CardHeader>
          <CardContent className="font-mono text-xl font-semibold text-emerald-300">
            {summary.supportedFiles}
          </CardContent>
        </Card>
        <Card className="border-slate-700">
          <CardHeader className="pb-1.5">
            <CardTitle className="text-[11px] font-medium text-slate-400">
              Unsupported files
            </CardTitle>
          </CardHeader>
          <CardContent className="font-mono text-xl font-semibold text-slate-300">
            {summary.unsupportedFiles}
          </CardContent>
        </Card>
        <Card className="border-cyan-400/15">
          <CardHeader className="pb-1.5">
            <CardTitle className="text-[11px] font-medium text-slate-400">
              Total size
            </CardTitle>
          </CardHeader>
          <CardContent className="font-mono text-xl font-semibold text-slate-50">
            {formatBytes(summary.totalSizeBytes)}
          </CardContent>
        </Card>
        <Card className="border-red-400/20">
          <CardHeader className="pb-1.5">
            <CardTitle className="text-[11px] font-medium text-slate-400">
              Validation errors
            </CardTitle>
          </CardHeader>
          <CardContent className="font-mono text-xl font-semibold text-red-300">
            {summary.validationErrorCount}
          </CardContent>
        </Card>
      </section>

      {/* Overall Upload Progress Bar */}
      {items.length > 0 ? (
        <Card className="border-cyan-400/20 bg-[#0B1728]/90">
          <CardContent className="space-y-2.5 pt-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-semibold text-slate-100">
                  Overall Queue Progress: {uploadStats.overallPercent}%
                </span>
                <span className="text-emerald-300">
                  Uploaded: {uploadStats.uploadedCount}/{uploadStats.eligibleCount}
                </span>
                {uploadStats.failedCount > 0 ? (
                  <span className="text-red-300">
                    Failed: {uploadStats.failedCount}
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-2">
                {isUploading ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleCancelAllUploads}
                  >
                    <XCircle className="size-3.5 text-red-300" aria-hidden="true" />
                    Cancel upload
                  </Button>
                ) : null}
                {uploadStats.failedCount > 0 || uploadStats.cancelledCount > 0 ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void handleUploadValidatedFiles(true)}
                  >
                    <RefreshCw className="size-3.5 text-cyan-300" aria-hidden="true" />
                    Retry failed upload
                  </Button>
                ) : null}
              </div>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#060D1B]">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-teal-400 transition-all"
                style={{ width: `${uploadStats.overallPercent}%` }}
              />
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Selected Files & Folders Expandable Table */}
      <Card className="border-cyan-400/20">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
          <div>
            <CardTitle className="text-base">Selected Files &amp; Folders</CardTitle>
            <CardDescription className="text-xs">
              Review validation status, folder counts, and per-file upload
              progress before submitting.
            </CardDescription>
          </div>
          {checkedIds.size > 0 ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={removeSelectedChecked}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Remove selected ({checkedIds.size})
            </Button>
          ) : null}
        </CardHeader>

        <CardContent>
          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-cyan-400/20 bg-[#060D1B]/60 p-8 text-center text-xs text-slate-400">
              No files or folders queued yet. Click <strong>Add Files</strong>,{" "}
              <strong>Add Folder</strong>, or drop items above.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead>
                  <tr className="border-b border-cyan-400/15 text-slate-400">
                    <th className="pb-2.5 pr-2">
                      <input
                        type="checkbox"
                        aria-label="Select all queued files"
                        checked={
                          items.length > 0 && checkedIds.size === items.length
                        }
                        onChange={(e) =>
                          setCheckedIds(
                            e.target.checked
                              ? new Set(items.map((i) => i.id))
                              : new Set(),
                          )
                        }
                        className="size-3.5 accent-cyan-400"
                      />
                    </th>
                    <th className="pb-2.5 pr-3">Name</th>
                    <th className="pb-2.5 pr-3">Type</th>
                    <th className="pb-2.5 pr-3">Size</th>
                    <th className="pb-2.5 pr-3">Files</th>
                    <th className="pb-2.5 pr-3">Status</th>
                    <th className="pb-2.5 pr-3">Progress</th>
                    <th className="pb-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cyan-400/10">
                  {folderTree.map((node) => {
                    if (node.kind === "folder") {
                      const isExpanded = expandedFolderKeys.has(node.key);
                      const folderItems = items.filter(
                        (i) => i.folderId === node.folderId,
                      );
                      const folderInvalidCount = folderItems.filter(
                        (i) => i.validationStatus === "invalid",
                      ).length;

                      return (
                        <FragmentGroup
                          key={node.key}
                          node={node}
                          folderItems={folderItems}
                          folderInvalidCount={folderInvalidCount}
                          isExpanded={isExpanded}
                          checkedIds={checkedIds}
                          selectedItemId={selectedItem?.id ?? null}
                          onToggleExpand={() => toggleFolderExpand(node.key)}
                          onRemoveFolder={() =>
                            node.folderId && removeFolderGroup(node.folderId)
                          }
                          onToggleCheck={(id) =>
                            setCheckedIds((prev) => {
                              const next = new Set(prev);
                              if (next.has(id)) next.delete(id);
                              else next.add(id);
                              return next;
                            })
                          }
                          onSelect={setSelectedItemId}
                          onRemoveItem={removeItem}
                          onCancelItem={handleCancelSingleUpload}
                          onRetryItem={(item) => void uploadSingleQueueItem(item, nextBatchId("retry"))}
                        />
                      );
                    }

                    const item = items.find((i) => i.id === node.itemId);
                    if (!item) return null;
                    return (
                      <FileTableRow
                        key={item.id}
                        item={item}
                        checked={checkedIds.has(item.id)}
                        isSelected={selectedItem?.id === item.id}
                        onToggleCheck={() =>
                          setCheckedIds((prev) => {
                            const next = new Set(prev);
                            if (next.has(item.id)) next.delete(item.id);
                            else next.add(item.id);
                            return next;
                          })
                        }
                        onSelect={() => setSelectedItemId(item.id)}
                        onRemove={() => removeItem(item.id)}
                        onCancel={() => handleCancelSingleUpload(item.id)}
                        onRetry={() =>
                          void uploadSingleQueueItem(item, nextBatchId("retry"))
                        }
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Split-Panel Folder & File Preview */}
      <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* LEFT PANEL — Folder Tree & Filename Search */}
        <Card className="border-cyan-400/20 bg-[#0B1728]/95">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Folder className="size-4 text-cyan-300" aria-hidden="true" />
                Folder &amp; File Tree
              </CardTitle>
              <div className="flex gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-[10px]"
                  onClick={() => {
                    const keys = new Set<string>();
                    const walk = (nodes: FolderTreeNode[]) => {
                      for (const n of nodes) {
                        if (n.kind === "folder") {
                          keys.add(n.key);
                          walk(n.children);
                        }
                      }
                    };
                    walk(folderTree);
                    setExpandedFolderKeys(keys);
                  }}
                >
                  Expand all
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-[10px]"
                  onClick={() => setExpandedFolderKeys(new Set())}
                >
                  Collapse
                </Button>
              </div>
            </div>
            <div className="relative pt-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <label htmlFor="upload-tree-search" className="sr-only">
                Search selected filenames
              </label>
              <input
                id="upload-tree-search"
                type="search"
                value={treeSearch}
                onChange={(e) => setTreeSearch(e.target.value)}
                placeholder="Search filenames..."
                className="h-8 w-full rounded-lg border border-cyan-400/20 bg-[#060D1B] pr-2 pl-8 text-xs text-slate-100 placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </CardHeader>
          <CardContent className="max-h-[420px] space-y-1 overflow-y-auto">
            {items.length === 0 ? (
              <p className="rounded-lg border border-slate-800 bg-[#060D1B] p-3 text-center text-xs text-slate-400">
                Folder hierarchy will appear here once files or directories are
                added.
              </p>
            ) : (
              renderTreeNodes(folderTree)
            )}
          </CardContent>
        </Card>

        {/* RIGHT PANEL — Item Details, Schema & Data Preview */}
        <Card className="border-cyan-400/20 bg-[#0B1728]/95">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Database className="size-4 text-cyan-300" aria-hidden="true" />
              {selectedItem
                ? selectedItem.fileName
                : "Selected File Inspector"}
            </CardTitle>
            <CardDescription className="text-xs">
              {selectedItem
                ? selectedItem.relativePath
                : "Select any item from the tree or table to inspect structure and data quality."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            {!selectedItem ? (
              <div className="rounded-xl border border-dashed border-cyan-400/20 bg-[#060D1B]/60 p-8 text-center text-slate-400">
                Nothing selected yet.
              </div>
            ) : (
              <>
                <div className="grid gap-3 rounded-xl border border-cyan-400/15 bg-[#060D1B] p-3.5 sm:grid-cols-2 md:grid-cols-4">
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase">Type</p>
                    <p className="mt-0.5 font-medium text-slate-100">
                      {FORMAT_LABELS[selectedItem.format]}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase">Size</p>
                    <p className="mt-0.5 font-mono text-slate-100">
                      {formatBytes(selectedItem.fileSize)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase">Status</p>
                    <span
                      className={cn(
                        "mt-0.5 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium",
                        getValidationBadgeClasses(
                          selectedItem.validationStatus,
                          selectedItem.uploadStatus,
                        ).className,
                      )}
                    >
                      {
                        getValidationBadgeClasses(
                          selectedItem.validationStatus,
                          selectedItem.uploadStatus,
                        ).label
                      }
                    </span>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase">
                      Records / Fields
                    </p>
                    <p className="mt-0.5 font-mono text-slate-100">
                      {selectedItem.inspection.recordCount ?? "N/A"} /{" "}
                      {selectedItem.inspection.fieldCount ?? "N/A"}
                    </p>
                  </div>
                </div>

                {/* Validation Messages */}
                {selectedItem.errors.length > 0 ? (
                  <div className="space-y-1 rounded-xl border border-red-400/35 bg-red-500/10 p-3 text-red-100">
                    {selectedItem.errors.map((err, i) => (
                      <p key={i} className="flex items-start gap-1.5">
                        <XCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                        {err}
                      </p>
                    ))}
                  </div>
                ) : null}

                {selectedItem.warnings.length > 0 ? (
                  <div className="space-y-1 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-amber-100">
                    {selectedItem.warnings.map((warn, i) => (
                      <p key={i} className="flex items-start gap-1.5">
                        <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                        {warn}
                      </p>
                    ))}
                  </div>
                ) : null}

                {/* Unsupported binary exclusion notice */}
                {selectedItem.format === "unsupported" ? (
                  <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-4 text-slate-300">
                    <p className="font-semibold text-slate-100">
                      Unsupported / Binary File (Metadata Only)
                    </p>
                    <p className="mt-1">
                      Parsed content preview is intentionally disabled. This
                      item is catalogued in local inventory only and will be
                      excluded from upload submission.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Data Quality & Field Summary */}
                    <div className="space-y-2 rounded-xl border border-cyan-400/15 bg-[#081224] p-3">
                      <p className="font-mono text-[10px] tracking-wider text-cyan-300 uppercase">
                        Detected Structure &amp; Quality Summary
                      </p>
                      <p className="text-slate-200">
                        {selectedItem.inspection.structureType} • Missing
                        values: {selectedItem.inspection.missingValueCount}
                      </p>
                      {selectedItem.inspection.fieldNames.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {selectedItem.inspection.fieldNames.map((field) => (
                            <code
                              key={field}
                              className="rounded border border-slate-700 bg-[#060D1B] px-1.5 py-0.5 font-mono text-[10px] text-cyan-200"
                            >
                              {field}
                            </code>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    {/* Preview Tabs (Table vs Raw JSON/Text) */}
                    {selectedItem.inspection.tablePreview.length > 0 ||
                    selectedItem.inspection.rawPreview ? (
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          {selectedItem.inspection.tablePreview.length > 0 ? (
                            <Button
                              type="button"
                              size="sm"
                              variant={previewTab === "table" ? "default" : "outline"}
                              onClick={() => setPreviewTab("table")}
                            >
                              Table Preview
                            </Button>
                          ) : null}
                          <Button
                            type="button"
                            size="sm"
                            variant={
                              previewTab === "raw" ||
                              selectedItem.inspection.tablePreview.length === 0
                                ? "default"
                                : "outline"
                            }
                            onClick={() => setPreviewTab("raw")}
                          >
                            {selectedItem.format === "json"
                              ? "Raw JSON Preview"
                              : "Content Preview"}
                          </Button>
                        </div>

                        {previewTab === "table" &&
                        selectedItem.inspection.tablePreview.length > 0 ? (
                          <div className="max-h-72 overflow-auto rounded-xl border border-cyan-400/15 bg-[#060D1B]">
                            <table className="w-full text-left font-mono text-[11px]">
                              <thead className="sticky top-0 bg-[#0B1728] text-slate-300">
                                <tr>
                                  {selectedItem.inspection.fieldNames.map((f) => (
                                    <th key={f} className="border-b border-slate-800 px-2.5 py-2">
                                      {f}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/80">
                                {selectedItem.inspection.tablePreview.map((row, idx) => (
                                  <tr key={idx}>
                                    {selectedItem.inspection.fieldNames.map((f) => (
                                      <td key={f} className="px-2.5 py-1.5 text-slate-200">
                                        {row[f] === null ? (
                                          <span className="text-slate-500">null</span>
                                        ) : (
                                          String(row[f])
                                        )}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <pre className="max-h-72 overflow-auto rounded-xl border border-cyan-400/15 bg-[#060D1B] p-3 font-mono text-[11px] text-cyan-100">
                            <code>{selectedItem.inspection.rawPreview}</code>
                          </pre>
                        )}
                      </div>
                    ) : null}
                  </>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}

function FragmentGroup({
  node,
  folderItems,
  folderInvalidCount,
  isExpanded,
  checkedIds,
  selectedItemId,
  onToggleExpand,
  onRemoveFolder,
  onToggleCheck,
  onSelect,
  onRemoveItem,
  onCancelItem,
  onRetryItem,
}: {
  node: FolderTreeNode;
  folderItems: QueuedUploadItem[];
  folderInvalidCount: number;
  isExpanded: boolean;
  checkedIds: Set<string>;
  selectedItemId: string | null;
  onToggleExpand: () => void;
  onRemoveFolder: () => void;
  onToggleCheck: (id: string) => void;
  onSelect: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onCancelItem: (id: string) => void;
  onRetryItem: (item: QueuedUploadItem) => void;
}) {
  const avgProgress =
    folderItems.length === 0
      ? 0
      : Math.round(
          folderItems.reduce((a, b) => a + b.progressPercent, 0) /
            folderItems.length,
        );

  return (
    <>
      <tr className="bg-[#081224]/90">
        <td className="py-2.5 pr-2" />
        <td className="py-2.5 pr-3">
          <button
            type="button"
            onClick={onToggleExpand}
            className="flex items-center gap-1.5 font-semibold text-cyan-100"
          >
            {isExpanded ? (
              <ChevronDown className="size-3.5" aria-hidden="true" />
            ) : (
              <ChevronRight className="size-3.5" aria-hidden="true" />
            )}
            <Folder className="size-4 text-cyan-300" aria-hidden="true" />
            <span>{node.name}</span>
          </button>
        </td>
        <td className="py-2.5 pr-3 text-slate-300">Folder</td>
        <td className="py-2.5 pr-3 font-mono text-slate-200">
          {formatBytes(node.totalSize)}
        </td>
        <td className="py-2.5 pr-3 font-mono text-slate-200">
          {node.fileCount}
        </td>
        <td className="py-2.5 pr-3">
          <Badge variant={folderInvalidCount > 0 ? "amber" : "teal"}>
            {folderInvalidCount > 0
              ? `${folderInvalidCount} issue(s)`
              : "Folder ready"}
          </Badge>
        </td>
        <td className="py-2.5 pr-3 font-mono text-slate-300">
          {avgProgress}%
        </td>
        <td className="py-2.5 text-right">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRemoveFolder}
            className="h-7 px-2 text-[11px] text-red-200 hover:bg-red-500/10"
          >
            <Trash2 className="size-3" aria-hidden="true" />
            Remove folder
          </Button>
        </td>
      </tr>
      {isExpanded
        ? folderItems.map((item) => (
            <FileTableRow
              key={item.id}
              item={item}
              indented
              checked={checkedIds.has(item.id)}
              isSelected={selectedItemId === item.id}
              onToggleCheck={() => onToggleCheck(item.id)}
              onSelect={() => onSelect(item.id)}
              onRemove={() => onRemoveItem(item.id)}
              onCancel={() => onCancelItem(item.id)}
              onRetry={() => onRetryItem(item)}
            />
          ))
        : null}
    </>
  );
}

function FileTableRow({
  item,
  indented = false,
  checked,
  isSelected,
  onToggleCheck,
  onSelect,
  onRemove,
  onCancel,
  onRetry,
}: {
  item: QueuedUploadItem;
  indented?: boolean;
  checked: boolean;
  isSelected: boolean;
  onToggleCheck: () => void;
  onSelect: () => void;
  onRemove: () => void;
  onCancel: () => void;
  onRetry: () => void;
}) {
  const badge = getValidationBadgeClasses(
    item.validationStatus,
    item.uploadStatus,
  );

  return (
    <tr className={cn(isSelected && "bg-cyan-400/10")}>
      <td className="py-2.5 pr-2">
        <input
          type="checkbox"
          aria-label={`Select ${item.relativePath}`}
          checked={checked}
          onChange={onToggleCheck}
          className="size-3.5 accent-cyan-400"
        />
      </td>
      <td className={cn("py-2.5 pr-3", indented && "pl-5")}>
        <button
          type="button"
          onClick={onSelect}
          className="flex min-w-0 items-center gap-2 text-left hover:text-cyan-200"
        >
          <FormatIcon format={item.format} className="size-3.5 shrink-0" />
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-100">{item.fileName}</p>
            <p className="truncate font-mono text-[10px] text-slate-400">
              {item.relativePath}
            </p>
          </div>
        </button>
      </td>
      <td className="py-2.5 pr-3 font-mono uppercase text-slate-300">
        {item.format}
      </td>
      <td className="py-2.5 pr-3 font-mono text-slate-300">
        {formatBytes(item.fileSize)}
      </td>
      <td className="py-2.5 pr-3 font-mono text-slate-400">1</td>
      <td className="py-2.5 pr-3">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium",
            badge.className,
          )}
        >
          {item.uploadStatus === "uploaded" ? (
            <ShieldCheck className="size-3" aria-hidden="true" />
          ) : null}
          {badge.label}
        </span>
      </td>
      <td className="py-2.5 pr-3">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#060D1B]">
            <div
              className={cn(
                "h-full transition-all",
                item.uploadStatus === "failed"
                  ? "bg-red-400"
                  : item.uploadStatus === "uploaded"
                    ? "bg-emerald-400"
                    : "bg-cyan-400",
              )}
              style={{ width: `${item.progressPercent}%` }}
            />
          </div>
          <span className="font-mono text-[10px] text-slate-300">
            {item.uploadStatus === "uploaded" ? (
              <CheckCircle2 className="size-3.5 text-emerald-300" aria-hidden="true" />
            ) : (
              `${item.progressPercent}%`
            )}
          </span>
        </div>
      </td>
      <td className="py-2.5 text-right">
        <div className="inline-flex items-center gap-1">
          {item.uploadStatus === "uploading" ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onCancel}
              aria-label={`Cancel upload for ${item.fileName}`}
            >
              <X className="size-3.5 text-amber-300" aria-hidden="true" />
            </Button>
          ) : null}
          {item.uploadStatus === "failed" || item.uploadStatus === "cancelled" ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onRetry}
              aria-label={`Retry upload for ${item.fileName}`}
            >
              <RefreshCw className="size-3.5 text-cyan-300" aria-hidden="true" />
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onRemove}
            aria-label={`Remove ${item.relativePath}`}
          >
            <Trash2 className="size-3.5 text-slate-400 hover:text-red-300" aria-hidden="true" />
          </Button>
        </div>
      </td>
    </tr>
  );
}
