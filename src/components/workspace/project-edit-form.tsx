"use client";

import { useActionState } from "react";
import { Archive, ArchiveRestore, Loader2, Save } from "lucide-react";
import {
  toggleArchiveProjectAction,
  updateProjectAction,
  type ProjectActionState,
} from "@/app/actions/projects";
import { AuthFeedback } from "@/components/auth/auth-feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  PROJECT_STATUSES,
  RESEARCH_DOMAIN_LABELS,
  RESEARCH_DOMAINS,
} from "@/lib/workspace/validation";
import type { ProjectRow } from "@/types/database";

const INITIAL_STATE: ProjectActionState = {
  status: "idle",
  message: "",
};

export function ProjectEditForm({ project }: { project: ProjectRow }) {
  const [editState, editAction, isEditing] = useActionState(
    updateProjectAction,
    INITIAL_STATE,
  );
  const [archiveState, archiveAction, isArchiving] = useActionState(
    toggleArchiveProjectAction,
    INITIAL_STATE,
  );

  const nextArchiveStatus =
    project.status === "archived" ? "active" : "archived";
  const titleError = editState.fieldErrors?.title?.[0];

  return (
    <div className="space-y-6">
      <form action={editAction} className="space-y-4" noValidate>
        <input type="hidden" name="projectId" value={project.id} />

        <AuthFeedback status={editState.status} message={editState.message} />

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="edit-project-title">Project title</Label>
            <Input
              id="edit-project-title"
              name="title"
              type="text"
              defaultValue={project.title}
              required
              disabled={isEditing}
              aria-invalid={Boolean(titleError)}
            />
            {titleError ? (
              <p className="text-xs text-red-300">{titleError}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-project-domain">Research domain</Label>
            <select
              id="edit-project-domain"
              name="researchDomain"
              defaultValue={project.research_domain}
              disabled={isEditing}
              className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-sm text-foreground focus-visible:border-cyan-400 focus-visible:ring-3 focus-visible:ring-cyan-400/20 focus-visible:outline-none"
            >
              {RESEARCH_DOMAINS.map((domain) => (
                <option key={domain} value={domain}>
                  {RESEARCH_DOMAIN_LABELS[domain]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-project-status">Status</Label>
            <select
              id="edit-project-status"
              name="status"
              defaultValue={project.status}
              disabled={isEditing}
              className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-sm text-foreground focus-visible:border-cyan-400 focus-visible:ring-3 focus-visible:ring-cyan-400/20 focus-visible:outline-none"
            >
              {PROJECT_STATUSES.map((statusOption) => (
                <option key={statusOption} value={statusOption}>
                  {statusOption.charAt(0).toUpperCase() + statusOption.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-project-description">Description</Label>
          <textarea
            id="edit-project-description"
            name="description"
            rows={4}
            defaultValue={project.description}
            disabled={isEditing}
            className="w-full rounded-lg border border-input bg-[#081224]/90 px-3 py-2 text-sm text-foreground focus-visible:border-cyan-400 focus-visible:ring-3 focus-visible:ring-cyan-400/20 focus-visible:outline-none disabled:opacity-50"
          />
        </div>

        <Button
          type="submit"
          disabled={isEditing}
          className="h-10 bg-cyan-400 px-5 font-semibold text-slate-950 hover:bg-cyan-300"
        >
          {isEditing ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Saving project...
            </>
          ) : (
            <>
              <Save className="size-4" aria-hidden="true" />
              Save project changes
            </>
          )}
        </Button>
      </form>

      <div className="border-t border-cyan-400/15 pt-4">
        <form action={archiveAction} className="space-y-3">
          <input type="hidden" name="projectId" value={project.id} />
          <input type="hidden" name="nextStatus" value={nextArchiveStatus} />
          <AuthFeedback
            status={archiveState.status}
            message={archiveState.message}
          />
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-medium text-slate-200">
                {project.status === "archived"
                  ? "Restore archived project"
                  : "Archive project"}
              </p>
              <p className="text-xs text-slate-400">
                Archived projects remain preserved in Supabase for audit and
                reference.
              </p>
            </div>
            <Button
              type="submit"
              variant="outline"
              disabled={isArchiving}
              className="shrink-0"
            >
              {isArchiving ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : project.status === "archived" ? (
                <>
                  <ArchiveRestore className="size-4" aria-hidden="true" />
                  Restore to Active
                </>
              ) : (
                <>
                  <Archive className="size-4" aria-hidden="true" />
                  Archive Project
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
