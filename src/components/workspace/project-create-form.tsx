"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { FolderPlus, Loader2 } from "lucide-react";
import {
  createProjectAction,
  type ProjectActionState,
} from "@/app/actions/projects";
import { AuthFeedback } from "@/components/auth/auth-feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DemoSession } from "@/lib/demo/session";
import { createDemoProjectInStorage } from "@/lib/demo/storage";
import {
  createProjectSchema,
  RESEARCH_DOMAIN_LABELS,
  RESEARCH_DOMAINS,
} from "@/lib/workspace/validation";

const INITIAL_STATE: ProjectActionState = {
  status: "idle",
  message: "",
};

export function ProjectCreateForm({
  onCreated,
  demoSession = null,
}: {
  onCreated?: () => void;
  demoSession?: DemoSession | null;
}) {
  const [serverState, formAction, isPending] = useActionState(
    createProjectAction,
    INITIAL_STATE,
  );
  const [demoState, setDemoState] = useState<ProjectActionState>(INITIAL_STATE);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    if (serverState.status === "success") {
      formRef.current?.reset();
      onCreated?.();
    }
  }, [serverState.status, onCreated]);

  const state = demoSession ? demoState : serverState;
  const titleError = state.fieldErrors?.title?.[0];
  const descriptionError = state.fieldErrors?.description?.[0];

  function handleDemoSubmit(event: FormEvent<HTMLFormElement>) {
    if (!demoSession) return;
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const parsed = createProjectSchema.safeParse({
      title: String(formData.get("title") ?? ""),
      description: String(formData.get("description") ?? ""),
      researchDomain: String(formData.get("researchDomain") ?? "general_anatomy"),
      status: String(formData.get("status") ?? "active"),
    });

    if (!parsed.success) {
      setDemoState({
        status: "error",
        message: "Please review the project fields below.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { project } = createDemoProjectInStorage(demoSession, parsed.data);
    formRef.current?.reset();
    setDemoState({
      status: "success",
      message: `Demo project "${project.title}" saved in browser storage.`,
      projectId: project.id,
    });
    onCreated?.();
  }

  return (
    <form
      ref={formRef}
      action={demoSession ? undefined : formAction}
      onSubmit={demoSession ? handleDemoSubmit : undefined}
      className="space-y-4"
      noValidate
    >
      <AuthFeedback status={state.status} message={state.message} />

      {state.status === "success" && state.projectId ? (
        <div className="text-xs">
          <Link
            href={`/projects/${state.projectId}`}
            className="font-medium text-cyan-300 hover:underline"
          >
            Open created project details &rarr;
          </Link>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="project-title">Project title</Label>
          <Input
            id="project-title"
            name="title"
            type="text"
            placeholder="Thoracic Educational Atlas"
            required
            disabled={isPending}
            aria-invalid={Boolean(titleError)}
          />
          {titleError ? (
            <p className="text-xs text-red-300">{titleError}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="project-domain">Research domain</Label>
          <select
            id="project-domain"
            name="researchDomain"
            defaultValue="general_anatomy"
            disabled={isPending}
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
          <Label htmlFor="project-status">Initial status</Label>
          <select
            id="project-status"
            name="status"
            defaultValue="active"
            disabled={isPending}
            className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-sm text-foreground focus-visible:border-cyan-400 focus-visible:ring-3 focus-visible:ring-cyan-400/20 focus-visible:outline-none"
          >
            <option value="active">Active</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="project-description">
          Scope &amp; summary <span className="text-slate-400">(optional)</span>
        </Label>
        <textarea
          id="project-description"
          name="description"
          rows={3}
          placeholder="Describe aggregate research objectives (no patient records)."
          disabled={isPending}
          className="w-full rounded-lg border border-input bg-[#081224]/90 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/75 focus-visible:border-cyan-400 focus-visible:ring-3 focus-visible:ring-cyan-400/20 focus-visible:outline-none disabled:opacity-50"
        />
        {descriptionError ? (
          <p className="text-xs text-red-300">{descriptionError}</p>
        ) : null}
      </div>

      <Button
        type="submit"
        disabled={isPending}
        className="h-10 bg-cyan-400 px-5 font-semibold text-slate-950 hover:bg-cyan-300"
      >
        {isPending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Creating project...
          </>
        ) : (
          <>
            <FolderPlus className="size-4" aria-hidden="true" />
            Create Research Project
          </>
        )}
      </Button>
    </form>
  );
}
