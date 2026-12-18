"use client";

import {
  Bookmark,
  Check,
  Copy,
  Database,
  Download,
  Info,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useActionState, useMemo, useState, type FormEvent } from "react";
import {
  addDatasetMetadataAction,
  toggleBookmarkAction,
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
import {
  addDemoDatasetMetadataInStorage,
  toggleDemoBookmarkInStorage,
} from "@/lib/demo/storage";
import { REFERENCE_DATASET_CATALOG } from "@/lib/knowledge/nipah-catalog";
import { serializeRowsToCsv } from "@/lib/workspace/csv-surveillance";
import {
  createDatasetMetadataSchema,
  DATASET_CATEGORIES,
  DATASET_CATEGORY_LABELS,
  DATASET_STATUS_LABELS,
  DATASET_VERIFICATION_STATUSES,
} from "@/lib/workspace/validation";
import type { UserRole } from "@/types/auth";
import type {
  BookmarkRow,
  DatasetCategory,
  DatasetMetadataRow,
  DatasetVerificationStatus,
  ProjectRow,
} from "@/types/database";

const INITIAL_STATE: EvidenceActionState = { status: "idle", message: "" };

interface UnifiedDatasetItem {
  key: string;
  datasetName: string;
  publishingOrg: string;
  category: DatasetCategory;
  description: string;
  publicationDate: string;
  version: string;
  citation: string;
  licence: string;
  sourceReference: string;
  verificationStatus: DatasetVerificationStatus;
  lastUpdatedDate: string;
}

function statusBadgeVariant(status: DatasetVerificationStatus) {
  switch (status) {
    case "verified_source":
      return "teal" as const;
    case "imported_aggregate_report":
      return "cyan" as const;
    case "available_reference":
      return "slate" as const;
    case "missing_information":
      return "amber" as const;
  }
}

interface DatasetRegistryViewProps {
  userEmail: string;
  userName?: string | null;
  role: UserRole | null;
  reducedMotion?: boolean;
  initialProjects?: ProjectRow[];
  initialDatasets?: DatasetMetadataRow[];
  initialBookmarks?: BookmarkRow[];
  demoSession?: DemoSession | null;
}

export function DatasetRegistryView({
  userEmail,
  userName,
  role,
  reducedMotion = false,
  initialProjects = [],
  initialDatasets = [],
  initialBookmarks = [],
  demoSession = null,
}: DatasetRegistryViewProps) {
  const { workspace } = useDemoWorkspace(demoSession);
  const isDemoMode = Boolean(demoSession);
  const canAuthor = hasPermission(role, "projects:create");
  const projects = useMemo(
    () => (isDemoMode ? (workspace?.projects ?? []) : initialProjects),
    [isDemoMode, workspace?.projects, initialProjects],
  );
  const [targetProjectId, setTargetProjectId] = useState<string>("");

  const userDatasets = useMemo(
    () =>
      isDemoMode ? (workspace?.datasetMetadata ?? []) : initialDatasets,
    [isDemoMode, workspace?.datasetMetadata, initialDatasets],
  );
  const bookmarks = useMemo(
    () => (isDemoMode ? (workspace?.bookmarks ?? []) : initialBookmarks),
    [isDemoMode, workspace?.bookmarks, initialBookmarks],
  );
  const displayName = isDemoMode
    ? workspace?.fullName || demoSession?.fullName || userEmail
    : userName;

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | DatasetCategory>(
    "all",
  );
  const [statusFilter, setStatusFilter] = useState<
    "all" | DatasetVerificationStatus
  >("all");
  const [sortBy, setSortBy] = useState<"name" | "org" | "status">("name");
  const [drawerItem, setDrawerItem] = useState<UnifiedDatasetItem | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [serverState, formAction, isPending] = useActionState(
    addDatasetMetadataAction,
    INITIAL_STATE,
  );
  const [demoState, setDemoState] =
    useState<EvidenceActionState>(INITIAL_STATE);
  const [, bookmarkAction] = useActionState(toggleBookmarkAction, INITIAL_STATE);

  const bookmarkedKeys = useMemo(
    () =>
      new Set(
        bookmarks
          .filter((b) => b.resource_type === "dataset")
          .map((b) => b.resource_key),
      ),
    [bookmarks],
  );

  const allDatasets = useMemo<UnifiedDatasetItem[]>(() => {
    const custom: UnifiedDatasetItem[] = userDatasets.map((d) => ({
      key: `ds-${d.id}`,
      datasetName: d.dataset_name,
      publishingOrg: d.publishing_org,
      category: d.category,
      description: d.description,
      publicationDate: d.publication_date,
      version: d.version,
      citation: d.citation,
      licence: d.licence,
      sourceReference: d.source_reference,
      verificationStatus: d.verification_status,
      lastUpdatedDate: d.last_updated_date,
    }));
    return [...custom, ...REFERENCE_DATASET_CATALOG];
  }, [userDatasets]);

  const filteredDatasets = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allDatasets.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }
      if (statusFilter !== "all" && item.verificationStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.datasetName.toLowerCase().includes(q) ||
        item.publishingOrg.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "org") {
        return a.publishingOrg.localeCompare(b.publishingOrg);
      }
      if (sortBy === "status") {
        return a.verificationStatus.localeCompare(b.verificationStatus);
      }
      return a.datasetName.localeCompare(b.datasetName);
    });
  }, [allDatasets, query, categoryFilter, statusFilter, sortBy]);

  async function handleCopyCitation(item: UnifiedDatasetItem) {
    const text = item.citation || `${item.datasetName} (${item.publishingOrg}). ${item.sourceReference}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(item.key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  }

  function handleExportCsv() {
    const csv = serializeRowsToCsv(
      [
        "dataset_name",
        "publishing_org",
        "category",
        "verification_status",
        "publication_date",
        "version",
        "licence",
        "source_reference",
        "citation",
        "last_updated_date",
      ],
      filteredDatasets.map((d) => [
        d.datasetName,
        d.publishingOrg,
        DATASET_CATEGORY_LABELS[d.category],
        DATASET_STATUS_LABELS[d.verificationStatus],
        d.publicationDate,
        d.version,
        d.licence,
        d.sourceReference,
        d.citation,
        d.lastUpdatedDate,
      ]),
    );

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bioscope-nipah-dataset-metadata.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleDemoSubmit(event: FormEvent<HTMLFormElement>) {
    if (!demoSession) return;
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const parsed = createDatasetMetadataSchema.safeParse({
      datasetName: String(fd.get("datasetName") ?? ""),
      publishingOrg: String(fd.get("publishingOrg") ?? ""),
      category: String(fd.get("category") ?? "published_literature"),
      description: String(fd.get("description") ?? ""),
      publicationDate: String(fd.get("publicationDate") ?? "") || "Unavailable",
      version: String(fd.get("version") ?? "") || "Unavailable",
      citation: String(fd.get("citation") ?? ""),
      licence: String(fd.get("licence") ?? "") || "Unavailable",
      sourceReference: String(fd.get("sourceReference") ?? ""),
      verificationStatus:
        String(fd.get("verificationStatus") ?? "") || "available_reference",
      lastUpdatedDate:
        String(fd.get("lastUpdatedDate") ?? "") || "Unavailable",
    });

    if (!parsed.success) {
      setDemoState({
        status: "error",
        message: "Please review dataset metadata fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    addDemoDatasetMetadataInStorage(demoSession, parsed.data);
    event.currentTarget.reset();
    setDemoState({
      status: "success",
      message: `Dataset metadata "${parsed.data.datasetName}" saved locally.`,
    });
  }

  const formState = isDemoMode ? demoState : serverState;

  return (
    <DashboardShell
      pageTitle="Dataset Registry"
      pageSubtitle="Metadata registry for Nipah virus literature, aggregate surveillance, and evaluation references"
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
      {/* Controls */}
      <div className="flex flex-col gap-3 rounded-2xl border border-cyan-400/15 bg-card/85 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <Input
              aria-label="Search datasets"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dataset name, org, or description..."
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as "all" | DatasetCategory)
              }
              className="h-9 rounded-lg border border-input bg-[#081224] px-3 text-xs text-slate-100"
            >
              <option value="all">All categories</option>
              {DATASET_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {DATASET_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by verification status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as "all" | DatasetVerificationStatus,
                )
              }
              className="h-9 rounded-lg border border-input bg-[#081224] px-3 text-xs text-slate-100"
            >
              <option value="all">All statuses</option>
              {DATASET_VERIFICATION_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {DATASET_STATUS_LABELS[st]}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort datasets"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "name" | "org" | "status")
              }
              className="h-9 rounded-lg border border-input bg-[#081224] px-3 text-xs text-slate-100"
            >
              <option value="name">Sort: Name</option>
              <option value="org">Sort: Organisation</option>
              <option value="status">Sort: Status</option>
            </select>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              disabled={filteredDatasets.length === 0}
            >
              <Download className="size-3.5" aria-hidden="true" />
              Export CSV
            </Button>

            {canAuthor ? (
              <Button
                type="button"
                size="sm"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                {showAddForm ? "Hide Form" : "Register Metadata"}
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Add Dataset Metadata Form */}
      {canAuthor && showAddForm ? (
        <Card className="border-cyan-400/25">
          <CardHeader>
            <CardTitle className="text-base">
              Register Research Dataset Metadata
            </CardTitle>
            <CardDescription>
              Document non-sensitive literature, aggregate surveillance, or
              evaluation metadata without uploading sequence or patient files.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              action={isDemoMode ? undefined : formAction}
              onSubmit={isDemoMode ? handleDemoSubmit : undefined}
              className="space-y-4"
              noValidate
            >
              <AuthFeedback status={formState.status} message={formState.message} />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="ds-name">Dataset name</Label>
                  <Input id="ds-name" name="datasetName" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ds-org">Publishing organisation</Label>
                  <Input id="ds-org" name="publishingOrg" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ds-category">Category</Label>
                  <select
                    id="ds-category"
                    name="category"
                    defaultValue="aggregate_surveillance"
                    className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-sm text-foreground"
                  >
                    {DATASET_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {DATASET_CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ds-status">Verification status</Label>
                  <select
                    id="ds-status"
                    name="verificationStatus"
                    defaultValue="available_reference"
                    className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-sm text-foreground"
                  >
                    {DATASET_VERIFICATION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {DATASET_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ds-source">Source reference / URL</Label>
                  <Input id="ds-source" name="sourceReference" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ds-licence">Licence</Label>
                  <Input
                    id="ds-licence"
                    name="licence"
                    placeholder="CC BY 4.0 or Unavailable"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ds-pub-date">Publication date</Label>
                  <Input
                    id="ds-pub-date"
                    name="publicationDate"
                    placeholder="2023 or Unavailable"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ds-version">Version</Label>
                  <Input
                    id="ds-version"
                    name="version"
                    placeholder="1.0 or Unavailable"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ds-citation">Citation</Label>
                <Input id="ds-citation" name="citation" />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ds-desc">Description</Label>
                <textarea
                  id="ds-desc"
                  name="description"
                  rows={3}
                  className="w-full rounded-lg border border-input bg-[#081224]/90 px-3 py-2 text-sm text-foreground"
                />
              </div>

              <Button
                type="submit"
                disabled={isPending}
                className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300"
              >
                Save Dataset Metadata
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Dataset List */}
      <div className="grid gap-4 md:grid-cols-2">
        {filteredDatasets.map((item) => {
          const isBookmarked = bookmarkedKeys.has(item.key);
          return (
            <Card key={item.key} className="border-cyan-400/15">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                      <Database
                        className="size-4 shrink-0 text-cyan-300"
                        aria-hidden="true"
                      />
                      <span>{item.datasetName}</span>
                    </CardTitle>
                    <CardDescription className="text-xs text-cyan-300/90">
                      {item.publishingOrg}
                    </CardDescription>
                  </div>
                  <Badge variant={statusBadgeVariant(item.verificationStatus)}>
                    {DATASET_STATUS_LABELS[item.verificationStatus]}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="slate" className="text-[10px]">
                    {DATASET_CATEGORY_LABELS[item.category]}
                  </Badge>
                  <span className="font-mono text-[11px] text-slate-400">
                    Version: {item.version}
                  </span>
                </div>

                <p className="line-clamp-2 leading-relaxed text-slate-300">
                  {item.description || "No description provided."}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDrawerItem(item)}
                  >
                    <Info className="size-3.5" aria-hidden="true" />
                    Details
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyCitation(item)}
                  >
                    {copiedKey === item.key ? (
                      <>
                        <Check className="size-3.5 text-teal-300" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" aria-hidden="true" />
                        Copy citation
                      </>
                    )}
                  </Button>

                  {isDemoMode ? (
                    <Button
                      type="button"
                      variant={isBookmarked ? "secondary" : "outline"}
                      size="sm"
                      onClick={() =>
                        toggleDemoBookmarkInStorage(demoSession!, {
                          resourceType: "dataset",
                          resourceKey: item.key,
                          title: item.datasetName,
                          sourceOrg: item.publishingOrg,
                          sourceUrl: item.sourceReference,
                        })
                      }
                    >
                      <Bookmark className="size-3.5" aria-hidden="true" />
                      {isBookmarked ? "Saved" : "Save reference"}
                    </Button>
                  ) : (
                    <form action={bookmarkAction}>
                      <input type="hidden" name="resourceType" value="dataset" />
                      <input type="hidden" name="resourceKey" value={item.key} />
                      <input
                        type="hidden"
                        name="title"
                        value={item.datasetName}
                      />
                      <input
                        type="hidden"
                        name="sourceOrg"
                        value={item.publishingOrg}
                      />
                      <input
                        type="hidden"
                        name="sourceUrl"
                        value={
                          item.sourceReference.startsWith("http")
                            ? item.sourceReference
                            : ""
                        }
                      />
                      <Button
                        type="submit"
                        variant={isBookmarked ? "secondary" : "outline"}
                        size="sm"
                      >
                        <Bookmark className="size-3.5" aria-hidden="true" />
                        {isBookmarked ? "Saved" : "Save reference"}
                      </Button>
                    </form>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Dataset Metadata Drawer */}
      {drawerItem ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Dataset metadata details"
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/75 backdrop-blur-xs"
        >
          <div className="h-full w-full max-w-lg overflow-y-auto border-l border-cyan-400/20 bg-[#081224] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-cyan-400/15 pb-4">
              <div>
                <Badge
                  variant={statusBadgeVariant(drawerItem.verificationStatus)}
                >
                  {DATASET_STATUS_LABELS[drawerItem.verificationStatus]}
                </Badge>
                <h2 className="mt-2 text-lg font-semibold text-slate-50">
                  {drawerItem.datasetName}
                </h2>
                <p className="text-xs text-cyan-300">
                  {drawerItem.publishingOrg}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setDrawerItem(null)}
                aria-label="Close dataset drawer"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            </div>

            <dl className="mt-5 space-y-3 text-xs">
              <div>
                <dt className="font-medium text-slate-400">Category</dt>
                <dd className="mt-0.5 text-slate-200">
                  {DATASET_CATEGORY_LABELS[drawerItem.category]}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-400">Description</dt>
                <dd className="mt-0.5 leading-relaxed text-slate-200">
                  {drawerItem.description || "Unavailable"}
                </dd>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="font-medium text-slate-400">
                    Publication Date
                  </dt>
                  <dd className="mt-0.5 font-mono text-slate-200">
                    {drawerItem.publicationDate}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-400">Version</dt>
                  <dd className="mt-0.5 font-mono text-slate-200">
                    {drawerItem.version}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-400">Licence</dt>
                  <dd className="mt-0.5 text-slate-200">
                    {drawerItem.licence}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-400">Last Updated</dt>
                  <dd className="mt-0.5 font-mono text-slate-200">
                    {drawerItem.lastUpdatedDate}
                  </dd>
                </div>
              </div>
              <div>
                <dt className="font-medium text-slate-400">Citation</dt>
                <dd className="mt-1 rounded-lg border border-cyan-400/15 bg-[#060d1b] p-2.5 font-mono text-[11px] text-slate-200">
                  {drawerItem.citation || "Unavailable"}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-400">Source Reference</dt>
                <dd className="mt-0.5 break-all text-cyan-300">
                  {drawerItem.sourceReference}
                </dd>
              </div>
            </dl>

            {canAuthor && projects.length > 0 ? (
              <div className="mt-5 space-y-2 border-t border-cyan-400/15 pt-4 text-xs">
                <p className="font-semibold text-slate-200">
                  Save Dataset Reference to Research Project
                </p>
                {isDemoMode ? (
                  <div className="flex flex-wrap gap-2">
                    <select
                      aria-label="Target project for dataset"
                      value={targetProjectId || projects[0]?.id || ""}
                      onChange={(e) => setTargetProjectId(e.target.value)}
                      className="h-9 flex-1 rounded-lg border border-cyan-400/20 bg-[#060d1b] px-2.5 text-xs text-slate-100"
                    >
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        if (!demoSession) return;
                        addDemoDatasetMetadataInStorage(demoSession, {
                          projectId: targetProjectId || projects[0]?.id || "",
                          datasetName: drawerItem.datasetName,
                          publishingOrg: drawerItem.publishingOrg,
                          category: drawerItem.category,
                          description: drawerItem.description,
                          publicationDate: drawerItem.publicationDate,
                          version: drawerItem.version,
                          citation: drawerItem.citation,
                          licence: drawerItem.licence,
                          sourceReference: drawerItem.sourceReference,
                          verificationStatus: drawerItem.verificationStatus,
                          lastUpdatedDate: drawerItem.lastUpdatedDate,
                        });
                        setDemoState({
                          status: "success",
                          message: `Saved "${drawerItem.datasetName}" to project workspace.`,
                        });
                      }}
                    >
                      Save to project
                    </Button>
                  </div>
                ) : (
                  <form action={formAction} className="flex flex-wrap gap-2">
                    <input type="hidden" name="datasetName" value={drawerItem.datasetName} />
                    <input type="hidden" name="publishingOrg" value={drawerItem.publishingOrg} />
                    <input type="hidden" name="category" value={drawerItem.category} />
                    <input type="hidden" name="description" value={drawerItem.description} />
                    <input type="hidden" name="publicationDate" value={drawerItem.publicationDate} />
                    <input type="hidden" name="version" value={drawerItem.version} />
                    <input type="hidden" name="citation" value={drawerItem.citation} />
                    <input type="hidden" name="licence" value={drawerItem.licence} />
                    <input type="hidden" name="sourceReference" value={drawerItem.sourceReference} />
                    <input type="hidden" name="verificationStatus" value={drawerItem.verificationStatus} />
                    <select
                      aria-label="Target project for dataset"
                      name="projectId"
                      defaultValue={projects[0]?.id ?? ""}
                      className="h-9 flex-1 rounded-lg border border-cyan-400/20 bg-[#060d1b] px-2.5 text-xs text-slate-100"
                    >
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                    <Button type="submit" size="sm" disabled={isPending}>
                      Save to project
                    </Button>
                  </form>
                )}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </DashboardShell>
  );
}
