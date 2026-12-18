"use client";

import { Archive, ArchiveRestore, Eye, FolderPlus, Search } from "lucide-react";
import Link from "next/link";
import { useActionState, useMemo, useState, type FormEvent } from "react";
import {
  toggleArchiveProjectAction,
  type ProjectActionState,
} from "@/app/actions/projects";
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
import { ProjectCreateForm } from "@/components/workspace/project-create-form";
import type { DemoSession } from "@/lib/demo/session";
import { toggleArchiveDemoProjectInStorage } from "@/lib/demo/storage";
import { RESEARCH_DOMAIN_LABELS } from "@/lib/workspace/validation";
import type { UserRole } from "@/types/auth";
import type { ProjectRow, ResearchReportRow } from "@/types/database";

const ARCHIVE_INITIAL: ProjectActionState = { status: "idle", message: "" };

function QuickArchiveButton({
  project,
  demoSession = null,
}: {
  project: ProjectRow;
  demoSession?: DemoSession | null;
}) {
  const [state, action, isPending] = useActionState(
    toggleArchiveProjectAction,
    ARCHIVE_INITIAL,
  );
  const nextStatus = project.status === "archived" ? "active" : "archived";

  function handleDemoArchive(event: FormEvent<HTMLFormElement>) {
    if (!demoSession) return;
    event.preventDefault();
    toggleArchiveDemoProjectInStorage(demoSession, project.id, nextStatus);
  }

  return (
    <form
      action={demoSession ? undefined : action}
      onSubmit={demoSession ? handleDemoArchive : undefined}
      className="flex items-center gap-2"
    >
      <input type="hidden" name="projectId" value={project.id} />
      <input type="hidden" name="nextStatus" value={nextStatus} />
      <Button
        type="submit"
        variant="outline"
        size="sm"
        disabled={isPending}
        title={
          state.status === "error"
            ? state.message
            : nextStatus === "archived"
              ? "Archive project"
              : "Restore project"
        }
      >
        {project.status === "archived" ? (
          <>
            <ArchiveRestore className="size-3.5" aria-hidden="true" />
            Restore
          </>
        ) : (
          <>
            <Archive className="size-3.5" aria-hidden="true" />
            Archive
          </>
        )}
      </Button>
    </form>
  );
}

interface WorkspaceBrowserProps {
  projects: ProjectRow[];
  reports: ResearchReportRow[];
  currentUserId: string;
  role: UserRole | null;
  canCreateProject: boolean;
  initialQuery?: string;
  initialShowCreate?: boolean;
  demoSession?: DemoSession | null;
}

export function WorkspaceBrowser({
  projects,
  reports,
  currentUserId,
  role,
  canCreateProject,
  initialQuery = "",
  initialShowCreate = false,
  demoSession = null,
}: WorkspaceBrowserProps) {
  const [query, setQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "draft" | "archived"
  >("all");
  const [showCreate, setShowCreate] = useState(
    canCreateProject && initialShowCreate,
  );

  const filteredProjects = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesStatus =
        statusFilter === "all" || project.status === statusFilter;
      if (!matchesStatus) return false;
      if (!normalizedQuery) return true;
      return (
        project.title.toLowerCase().includes(normalizedQuery) ||
        project.description.toLowerCase().includes(normalizedQuery) ||
        project.slug.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [projects, query, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-cyan-400/15 bg-card/85 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <Input
              aria-label="Filter projects"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, slug, or description..."
              className="pl-9"
            />
          </div>

          <div
            role="group"
            aria-label="Filter projects by status"
            className="flex flex-wrap items-center gap-1.5"
          >
            {(["all", "active", "draft", "archived"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                aria-pressed={statusFilter === status}
                className={`h-8 rounded-lg border px-3 text-xs font-medium capitalize transition-colors ${
                  statusFilter === status
                    ? "border-cyan-400/50 bg-cyan-400/15 text-cyan-200"
                    : "border-cyan-400/15 bg-[#081224] text-slate-300 hover:border-cyan-400/35"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {canCreateProject ? (
          <Button
            type="button"
            onClick={() => setShowCreate((prev) => !prev)}
            className="h-9 bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300"
          >
            <FolderPlus className="size-4" aria-hidden="true" />
            {showCreate ? "Hide Create Form" : "New Research Project"}
          </Button>
        ) : (
          <Badge variant="slate">
            Read-only workspace ({role ?? "analyst"})
          </Badge>
        )}
      </div>

      {/* Create Project Panel */}
      {canCreateProject && showCreate ? (
        <Card className="border-cyan-400/25">
          <CardHeader>
            <CardTitle className="text-base">
              Create New Research Project
            </CardTitle>
            <CardDescription>
              {demoSession
                ? "Demo projects persist in browser localStorage and stay isolated from live Supabase tables."
                : "Projects persist directly to Supabase under your Researcher or Administrator account."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProjectCreateForm demoSession={demoSession} />
          </CardContent>
        </Card>
      ) : null}

      {/* Projects Grid */}
      <section aria-labelledby="workspace-projects-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="workspace-projects-heading"
            className="text-base font-semibold text-slate-100"
          >
            Research Projects ({filteredProjects.length})
          </h2>
        </div>

        {filteredProjects.length === 0 ? (
          <Card className="border-dashed border-cyan-400/20">
            <CardContent className="flex flex-col items-center justify-center py-10 text-center">
              <p className="text-sm font-medium text-slate-200">
                {projects.length === 0
                  ? "No research projects in your workspace yet"
                  : "No projects match your current filter"}
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-400">
                {projects.length === 0
                  ? canCreateProject
                    ? "Create your first research project to organize aggregate studies and team access."
                    : "Projects shared with your account by Researchers will appear here."
                  : "Clear the search query or switch the status filter to see all accessible projects."}
              </p>
              {projects.length === 0 && canCreateProject && !showCreate ? (
                <Button
                  type="button"
                  onClick={() => setShowCreate(true)}
                  className="mt-4 bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300"
                >
                  <FolderPlus className="size-4" aria-hidden="true" />
                  Create first project
                </Button>
              ) : null}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredProjects.map((project) => {
              const canMutate =
                project.owner_id === currentUserId || role === "administrator";
              const statusVariant =
                project.status === "active"
                  ? "teal"
                  : project.status === "archived"
                    ? "slate"
                    : "amber";

              return (
                <Card key={project.id} className="border-cyan-400/15">
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <CardTitle className="truncate text-base">
                          {project.title}
                        </CardTitle>
                        <p className="truncate font-mono text-[11px] text-slate-400">
                          {project.slug}
                        </p>
                      </div>
                      <Badge variant={statusVariant}>{project.status}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-300">
                      {project.description || "No project summary provided."}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cyan-400/10 pt-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="cyan" className="text-[10px]">
                          {RESEARCH_DOMAIN_LABELS[project.research_domain]}
                        </Badge>
                        <span className="font-mono text-[11px] text-slate-400">
                          {new Date(project.updated_at).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          href={`/projects/${project.id}`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-cyan-400/25 bg-[#081224] px-3 text-xs font-medium text-cyan-200 hover:bg-cyan-400/10"
                        >
                          <Eye className="size-3.5" aria-hidden="true" />
                          Details
                        </Link>
                        {canMutate ? (
                          <QuickArchiveButton
                            project={project}
                            demoSession={demoSession}
                          />
                        ) : null}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Authorized Reports Summary */}
      <section aria-labelledby="workspace-reports-heading" className="space-y-3">
        <h2
          id="workspace-reports-heading"
          className="text-base font-semibold text-slate-100"
        >
          Authorised Aggregate Reports ({reports.length})
        </h2>

        {reports.length === 0 ? (
          <Card className="border-dashed border-cyan-400/20">
            <CardContent className="py-8 text-center">
              <p className="text-sm font-medium text-slate-200">
                No authorised reports available yet
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Aggregate reports linked to your accessible projects or shared
                with your role will appear here.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {reports.map((report) => (
              <Card key={report.id} className="border-cyan-400/15">
                <CardContent className="flex items-start justify-between gap-3 p-4">
                  <div className="min-w-0 space-y-1">
                    <Link
                      href={`/projects/${report.project_id}`}
                      className="block truncate text-sm font-medium text-slate-100 hover:text-cyan-300"
                    >
                      {report.title}
                    </Link>
                    <p className="line-clamp-2 text-xs text-slate-400">
                      {report.summary || "Aggregate research summary"}
                    </p>
                  </div>
                  <Badge variant="teal" className="shrink-0">
                    {report.visibility}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
