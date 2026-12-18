"use client";

import {
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FolderPlus,
  HelpCircle,
  Plus,
  Search,
} from "lucide-react";
import { useActionState, useMemo, useState, type FormEvent } from "react";
import {
  addPublicationAction,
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
  addDemoPublicationInStorage,
  toggleDemoBookmarkInStorage,
} from "@/lib/demo/storage";
import {
  KNOWLEDGE_SECTIONS,
  NIPAH_FAQS,
  NIPAH_GLOSSARY,
  VERIFIED_NIPAH_PUBLICATIONS,
  type KnowledgeArticle,
} from "@/lib/knowledge/nipah-catalog";
import {
  createPublicationSchema,
  PUBLICATION_CATEGORIES,
  PUBLICATION_CATEGORY_LABELS,
} from "@/lib/workspace/validation";
import type { UserRole } from "@/types/auth";
import type {
  BookmarkRow,
  ProjectRow,
  PublicationCategory,
  PublicationRow,
} from "@/types/database";

const INITIAL_STATE: EvidenceActionState = { status: "idle", message: "" };

interface KnowledgeHubViewProps {
  userEmail: string;
  userName?: string | null;
  role: UserRole | null;
  reducedMotion?: boolean;
  initialProjects?: ProjectRow[];
  initialSavedPublications?: PublicationRow[];
  initialBookmarks?: BookmarkRow[];
  demoSession?: DemoSession | null;
}

export function KnowledgeHubView({
  userEmail,
  userName,
  role,
  reducedMotion = false,
  initialProjects = [],
  initialSavedPublications = [],
  initialBookmarks = [],
  demoSession = null,
}: KnowledgeHubViewProps) {
  const { workspace } = useDemoWorkspace(demoSession);
  const isDemoMode = Boolean(demoSession);

  const projects = isDemoMode ? (workspace?.projects ?? []) : initialProjects;
  const savedPublications = useMemo(
    () =>
      isDemoMode ? (workspace?.publications ?? []) : initialSavedPublications,
    [isDemoMode, workspace?.publications, initialSavedPublications],
  );
  const bookmarks = useMemo(
    () => (isDemoMode ? (workspace?.bookmarks ?? []) : initialBookmarks),
    [isDemoMode, workspace?.bookmarks, initialBookmarks],
  );

  const displayName = isDemoMode
    ? workspace?.fullName || demoSession?.fullName || userEmail
    : userName;
  const canAuthor = hasPermission(role, "projects:create");

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<
    "all" | PublicationCategory
  >("all");
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    projects[0]?.id ?? "",
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [serverPubState, pubAction, pubPending] = useActionState(
    addPublicationAction,
    INITIAL_STATE,
  );
  const [demoPubState, setDemoPubState] =
    useState<EvidenceActionState>(INITIAL_STATE);
  const [, bookmarkAction] = useActionState(toggleBookmarkAction, INITIAL_STATE);

  const bookmarkedKeys = useMemo(
    () =>
      new Set(
        bookmarks
          .filter((b) => b.resource_type === "publication")
          .map((b) => b.resource_key),
      ),
    [bookmarks],
  );

  const combinedArticles = useMemo<KnowledgeArticle[]>(() => {
    const customMapped: KnowledgeArticle[] = savedPublications.map((pub) => ({
      key: `saved-${pub.id}`,
      title: pub.title,
      sourceOrg: pub.source_org,
      publicationDate: pub.publication_date,
      sourceUrl: pub.source_url,
      summary: pub.summary,
      category: pub.category,
      lastReviewedDate: pub.last_reviewed_date,
    }));
    return [...customMapped, ...VERIFIED_NIPAH_PUBLICATIONS];
  }, [savedPublications]);

  const filteredArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return combinedArticles.filter((article) => {
      const matchesCategory =
        categoryFilter === "all" || article.category === categoryFilter;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        article.title.toLowerCase().includes(q) ||
        article.sourceOrg.toLowerCase().includes(q) ||
        article.summary.toLowerCase().includes(q)
      );
    });
  }, [combinedArticles, query, categoryFilter]);

  function toggleExpanded(key: string) {
    setExpandedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function handleDemoBookmark(article: KnowledgeArticle) {
    if (!demoSession) return;
    const added = toggleDemoBookmarkInStorage(demoSession, {
      resourceType: "publication",
      resourceKey: article.key,
      title: article.title,
      sourceOrg: article.sourceOrg,
      sourceUrl: article.sourceUrl,
    });
    setStatusMessage(
      added
        ? `Bookmarked "${article.title}".`
        : `Removed bookmark for "${article.title}".`,
    );
  }

  function handleSaveToProjectDemo(article: KnowledgeArticle) {
    if (!demoSession) return;
    addDemoPublicationInStorage(demoSession, {
      projectId: selectedProjectId || null,
      title: article.title,
      sourceOrg: article.sourceOrg,
      publicationDate: article.publicationDate,
      sourceUrl: article.sourceUrl,
      summary: article.summary,
      category: article.category,
      lastReviewedDate: article.lastReviewedDate,
    });
    setStatusMessage(
      selectedProjectId
        ? `Saved "${article.title}" to selected project.`
        : `Saved "${article.title}" to Saved Publications.`,
    );
  }

  function handleDemoAddCustomPub(event: FormEvent<HTMLFormElement>) {
    if (!demoSession) return;
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const parsed = createPublicationSchema.safeParse({
      projectId: String(fd.get("projectId") ?? ""),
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
      setDemoPubState({
        status: "error",
        message: "Please review the publication fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    addDemoPublicationInStorage(demoSession, parsed.data);
    event.currentTarget.reset();
    setDemoPubState({
      status: "success",
      message: `Saved publication "${parsed.data.title}".`,
    });
  }

  const pubState = isDemoMode ? demoPubState : serverPubState;

  return (
    <DashboardShell
      pageTitle="Nipah Knowledge Hub"
      pageSubtitle="Authoritative WHO, CDC, NCDC, and ICMR Nipah virus research references"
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
      {/* Educational Knowledge Sections */}
      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {KNOWLEDGE_SECTIONS.map((section) => (
          <Card key={section.id} className="border-cyan-400/15">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-cyan-200">
                {section.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs leading-relaxed text-slate-300">
              {section.body.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
              {section.bulletPoints ? (
                <ul className="list-disc space-y-1 pl-4 text-slate-300">
                  {section.bulletPoints.map((point, idx) => (
                    <li key={idx}>{point}</li>
                  ))}
                </ul>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </section>

      {/* Search & Filter Controls */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-cyan-400/15 bg-card/85 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <Input
              aria-label="Search Nipah publications"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search publications, WHO/CDC/ICMR sources..."
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter("all")}
              className={`h-8 rounded-lg border px-3 text-xs font-medium ${
                categoryFilter === "all"
                  ? "border-cyan-400/50 bg-cyan-400/15 text-cyan-200"
                  : "border-cyan-400/15 bg-[#081224] text-slate-300"
              }`}
            >
              All ({combinedArticles.length})
            </button>
            {PUBLICATION_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`h-8 rounded-lg border px-2.5 text-xs font-medium ${
                  categoryFilter === cat
                    ? "border-cyan-400/50 bg-cyan-400/15 text-cyan-200"
                    : "border-cyan-400/15 bg-[#081224] text-slate-300"
                }`}
              >
                {PUBLICATION_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        {canAuthor ? (
          <div className="flex flex-col gap-2 rounded-xl border border-cyan-400/15 bg-[#081224]/70 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
            <span className="text-slate-300">
              Target project when clicking{" "}
              <strong className="text-cyan-200">Save to project</strong>:
            </span>
            <select
              aria-label="Target project for saving publications"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="h-9 rounded-lg border border-input bg-[#0c182e] px-3 text-xs text-slate-100"
            >
              <option value="">General Saved Publications (No project)</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {statusMessage ? (
          <AuthFeedback status="success" message={statusMessage} />
        ) : null}

        {/* Publication Cards */}
        {filteredArticles.length === 0 ? (
          <Card className="border-dashed border-cyan-400/20">
            <CardContent className="py-8 text-center text-xs text-slate-400">
              No publications match your search or category filter.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredArticles.map((article) => {
              const isExpanded = Boolean(expandedKeys[article.key]);
              const isBookmarked = bookmarkedKeys.has(article.key);
              const isUserSaved = article.key.startsWith("saved-");

              return (
                <Card key={article.key} className="border-cyan-400/15">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <CardTitle className="text-sm font-semibold text-slate-100">
                          {article.title}
                        </CardTitle>
                        <CardDescription className="text-xs text-cyan-300/90">
                          {article.sourceOrg}
                        </CardDescription>
                      </div>
                      <Badge variant="teal" className="shrink-0 text-[10px]">
                        {PUBLICATION_CATEGORY_LABELS[article.category]}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <div className="flex flex-wrap gap-3 font-mono text-[11px] text-slate-400">
                      <span>Published: {article.publicationDate}</span>
                      <span>Reviewed: {article.lastReviewedDate}</span>
                    </div>

                    <p
                      className={`leading-relaxed text-slate-300 ${
                        isExpanded ? "" : "line-clamp-2"
                      }`}
                    >
                      {article.summary}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => toggleExpanded(article.key)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-cyan-400/20 px-2.5 text-xs text-slate-200 hover:bg-cyan-400/10"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="size-3.5" aria-hidden="true" />
                            Collapse
                          </>
                        ) : (
                          <>
                            <ChevronDown className="size-3.5" aria-hidden="true" />
                            Expand summary
                          </>
                        )}
                      </button>

                      <a
                        href={article.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-cyan-400/25 bg-[#081224] px-2.5 text-xs font-medium text-cyan-200 hover:bg-cyan-400/10"
                      >
                        Open original source
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </a>

                      {isDemoMode ? (
                        <Button
                          type="button"
                          variant={isBookmarked ? "secondary" : "outline"}
                          size="sm"
                          onClick={() => handleDemoBookmark(article)}
                        >
                          <Bookmark className="size-3.5" aria-hidden="true" />
                          {isBookmarked ? "Bookmarked" : "Bookmark"}
                        </Button>
                      ) : (
                        <form action={bookmarkAction}>
                          <input
                            type="hidden"
                            name="resourceType"
                            value="publication"
                          />
                          <input
                            type="hidden"
                            name="resourceKey"
                            value={article.key}
                          />
                          <input
                            type="hidden"
                            name="title"
                            value={article.title}
                          />
                          <input
                            type="hidden"
                            name="sourceOrg"
                            value={article.sourceOrg}
                          />
                          <input
                            type="hidden"
                            name="sourceUrl"
                            value={article.sourceUrl}
                          />
                          <Button
                            type="submit"
                            variant={isBookmarked ? "secondary" : "outline"}
                            size="sm"
                          >
                            <Bookmark className="size-3.5" aria-hidden="true" />
                            {isBookmarked ? "Bookmarked" : "Bookmark"}
                          </Button>
                        </form>
                      )}

                      {canAuthor && !isUserSaved ? (
                        isDemoMode ? (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleSaveToProjectDemo(article)}
                            className="bg-cyan-400 text-slate-950 hover:bg-cyan-300"
                          >
                            <FolderPlus className="size-3.5" aria-hidden="true" />
                            Save to project
                          </Button>
                        ) : (
                          <form action={pubAction}>
                            <input
                              type="hidden"
                              name="projectId"
                              value={selectedProjectId}
                            />
                            <input
                              type="hidden"
                              name="title"
                              value={article.title}
                            />
                            <input
                              type="hidden"
                              name="sourceOrg"
                              value={article.sourceOrg}
                            />
                            <input
                              type="hidden"
                              name="publicationDate"
                              value={article.publicationDate}
                            />
                            <input
                              type="hidden"
                              name="sourceUrl"
                              value={article.sourceUrl}
                            />
                            <input
                              type="hidden"
                              name="summary"
                              value={article.summary}
                            />
                            <input
                              type="hidden"
                              name="category"
                              value={article.category}
                            />
                            <input
                              type="hidden"
                              name="lastReviewedDate"
                              value={article.lastReviewedDate}
                            />
                            <Button
                              type="submit"
                              size="sm"
                              disabled={pubPending}
                              className="bg-cyan-400 text-slate-950 hover:bg-cyan-300"
                            >
                              <FolderPlus
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              Save to project
                            </Button>
                          </form>
                        )
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Add Custom Verified Publication */}
      {canAuthor ? (
        <Card id="add-publication" className="border-cyan-400/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="size-4 text-cyan-300" aria-hidden="true" />
              Add Publication Reference
            </CardTitle>
            <CardDescription>
              Save an external Nipah virus publication URL and metadata to your
              workspace.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              action={isDemoMode ? undefined : pubAction}
              onSubmit={isDemoMode ? handleDemoAddCustomPub : undefined}
              className="space-y-4"
              noValidate
            >
              <AuthFeedback status={pubState.status} message={pubState.message} />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="kh-pub-title">Title</Label>
                  <Input
                    id="kh-pub-title"
                    name="title"
                    required
                    placeholder="Nipah Virus Surveillance Bulletin"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="kh-pub-org">Source organisation</Label>
                  <Input
                    id="kh-pub-org"
                    name="sourceOrg"
                    required
                    placeholder="WHO / CDC / ICMR-NIV"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="kh-pub-date">Publication date</Label>
                  <Input
                    id="kh-pub-date"
                    name="publicationDate"
                    placeholder="2024 or Unavailable"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="kh-pub-url">Source URL</Label>
                  <Input
                    id="kh-pub-url"
                    name="sourceUrl"
                    type="url"
                    required
                    placeholder="https://www.who.int/..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="kh-pub-project">Link to project</Label>
                  <select
                    id="kh-pub-project"
                    name="projectId"
                    defaultValue={selectedProjectId}
                    className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-sm text-foreground"
                  >
                    <option value="">General Saved Publications</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="kh-pub-summary">Summary</Label>
                <textarea
                  id="kh-pub-summary"
                  name="summary"
                  rows={3}
                  placeholder="Summary of published public health findings..."
                  className="w-full rounded-lg border border-input bg-[#081224]/90 px-3 py-2 text-sm text-foreground"
                />
              </div>

              <Button
                type="submit"
                disabled={pubPending}
                className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300"
              >
                <Plus className="size-4" aria-hidden="true" />
                Save Publication Reference
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* FAQs & Scientific Glossary */}
      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="border-cyan-400/15">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <HelpCircle className="size-4 text-cyan-300" aria-hidden="true" />
              Frequently Asked Questions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {NIPAH_FAQS.map((faq) => (
              <div
                key={faq.question}
                className="rounded-xl border border-cyan-400/10 bg-[#081224]/70 p-3.5"
              >
                <p className="text-xs font-semibold text-slate-100">
                  {faq.question}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {faq.answer}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-cyan-400/15">
          <CardHeader>
            <CardTitle className="text-base">Scientific Glossary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {NIPAH_GLOSSARY.map((item) => (
              <div
                key={item.term}
                className="rounded-xl border border-cyan-400/10 bg-[#081224]/70 p-3.5"
              >
                <p className="font-mono text-xs font-semibold text-teal-300">
                  {item.term}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {item.definition}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </DashboardShell>
  );
}
