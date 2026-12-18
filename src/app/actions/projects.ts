"use server";

import { revalidatePath } from "next/cache";
import { hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  archiveProjectSchema,
  buildProjectSlug,
  createProjectSchema,
  updateProjectSchema,
} from "@/lib/workspace/validation";

export interface ProjectActionState {
  status: "idle" | "error" | "success";
  message: string;
  projectId?: string;
  fieldErrors?: Record<string, string[]>;
}

function getStringField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

async function resolveActiveActor() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      error: "Supabase is not configured for this environment.",
      supabase: null,
      userId: null,
      role: null,
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      error: "Authentication required.",
      supabase: null,
      userId: null,
      role: null,
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile || !profile.is_active) {
    return {
      error: "An active BioScope profile is required for this action.",
      supabase: null,
      userId: null,
      role: null,
    };
  }

  return {
    error: null,
    supabase,
    userId: user.id,
    role: profile.role,
  };
}

export async function createProjectAction(
  _prevState: ProjectActionState,
  formData: FormData,
): Promise<ProjectActionState> {
  const parsed = createProjectSchema.safeParse({
    title: getStringField(formData, "title"),
    description: getStringField(formData, "description"),
    researchDomain: getStringField(formData, "researchDomain") || "general_anatomy",
    status: getStringField(formData, "status") || "active",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please review the project fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const actor = await resolveActiveActor();
  if (actor.error || !actor.supabase || !actor.userId || !actor.role) {
    return {
      status: "error",
      message: actor.error ?? "Authentication required.",
    };
  }

  if (!hasPermission(actor.role, "projects:create")) {
    return {
      status: "error",
      message:
        "Forbidden: only Researchers and Administrators can create research projects.",
    };
  }

  const slugSuffix = Math.random().toString(36).slice(2, 7);
  const slug = buildProjectSlug(parsed.data.title, slugSuffix);

  const { data: created, error: insertError } = await actor.supabase
    .from("projects")
    .insert({
      owner_id: actor.userId,
      title: parsed.data.title,
      slug,
      description: parsed.data.description,
      research_domain: parsed.data.researchDomain,
      status: parsed.data.status,
    })
    .select("id, title")
    .single();

  if (insertError || !created) {
    return {
      status: "error",
      message: insertError?.message ?? "Could not create research project.",
    };
  }

  try {
    await actor.supabase.rpc("record_activity", {
      p_action: "project.created",
      p_resource_type: "projects",
      p_resource_id: created.id,
      p_metadata: {
        title: created.title,
        research_domain: parsed.data.researchDomain,
      },
    });
  } catch {
    // Non-blocking audit log.
  }

  revalidatePath("/dashboard");
  revalidatePath("/workspace");
  revalidatePath("/history");

  return {
    status: "success",
    message: `Project "${created.title}" created.`,
    projectId: created.id,
  };
}

export async function updateProjectAction(
  _prevState: ProjectActionState,
  formData: FormData,
): Promise<ProjectActionState> {
  const parsed = updateProjectSchema.safeParse({
    projectId: getStringField(formData, "projectId"),
    title: getStringField(formData, "title"),
    description: getStringField(formData, "description"),
    researchDomain: getStringField(formData, "researchDomain"),
    status: getStringField(formData, "status"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please review the project fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const actor = await resolveActiveActor();
  if (actor.error || !actor.supabase || !actor.userId || !actor.role) {
    return {
      status: "error",
      message: actor.error ?? "Authentication required.",
    };
  }

  const { data: existing, error: fetchError } = await actor.supabase
    .from("projects")
    .select("id, owner_id")
    .eq("id", parsed.data.projectId)
    .maybeSingle();

  if (fetchError || !existing) {
    return {
      status: "error",
      message: "Project not found or not accessible.",
    };
  }

  const isOwnerOrAdmin =
    existing.owner_id === actor.userId || actor.role === "administrator";
  if (!isOwnerOrAdmin) {
    return {
      status: "error",
      message: "Forbidden: only the project owner or an Administrator can update this project.",
    };
  }

  const { error: updateError } = await actor.supabase
    .from("projects")
    .update({
      title: parsed.data.title,
      description: parsed.data.description,
      research_domain: parsed.data.researchDomain,
      status: parsed.data.status,
    })
    .eq("id", parsed.data.projectId);

  if (updateError) {
    return {
      status: "error",
      message: updateError.message,
    };
  }

  try {
    await actor.supabase.rpc("record_activity", {
      p_action: "project.updated",
      p_resource_type: "projects",
      p_resource_id: parsed.data.projectId,
      p_metadata: { status: parsed.data.status },
    });
  } catch {
    // Non-blocking audit log.
  }

  revalidatePath("/dashboard");
  revalidatePath("/workspace");
  revalidatePath("/history");
  revalidatePath(`/projects/${parsed.data.projectId}`);

  return {
    status: "success",
    message: "Project changes saved.",
    projectId: parsed.data.projectId,
  };
}

export async function toggleArchiveProjectAction(
  _prevState: ProjectActionState,
  formData: FormData,
): Promise<ProjectActionState> {
  const parsed = archiveProjectSchema.safeParse({
    projectId: getStringField(formData, "projectId"),
    nextStatus: getStringField(formData, "nextStatus") || "archived",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Invalid project archive request.",
    };
  }

  const actor = await resolveActiveActor();
  if (actor.error || !actor.supabase || !actor.userId || !actor.role) {
    return {
      status: "error",
      message: actor.error ?? "Authentication required.",
    };
  }

  const { data: existing, error: fetchError } = await actor.supabase
    .from("projects")
    .select("id, owner_id")
    .eq("id", parsed.data.projectId)
    .maybeSingle();

  if (fetchError || !existing) {
    return {
      status: "error",
      message: "Project not found or not accessible.",
    };
  }

  if (existing.owner_id !== actor.userId && actor.role !== "administrator") {
    return {
      status: "error",
      message: "Forbidden: only the project owner or an Administrator can change archive status.",
    };
  }

  const { error: updateError } = await actor.supabase
    .from("projects")
    .update({ status: parsed.data.nextStatus })
    .eq("id", parsed.data.projectId);

  if (updateError) {
    return {
      status: "error",
      message: updateError.message,
    };
  }

  try {
    await actor.supabase.rpc("record_activity", {
      p_action:
        parsed.data.nextStatus === "archived"
          ? "project.archived"
          : "project.restored",
      p_resource_type: "projects",
      p_resource_id: parsed.data.projectId,
      p_metadata: { status: parsed.data.nextStatus },
    });
  } catch {
    // Non-blocking audit log.
  }

  revalidatePath("/dashboard");
  revalidatePath("/workspace");
  revalidatePath("/history");
  revalidatePath(`/projects/${parsed.data.projectId}`);

  return {
    status: "success",
    message:
      parsed.data.nextStatus === "archived"
        ? "Project archived."
        : "Project restored to active.",
    projectId: parsed.data.projectId,
  };
}
