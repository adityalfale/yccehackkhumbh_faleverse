"use server";

import { revalidatePath } from "next/cache";
import { canManageUserRoles } from "@/lib/auth/rbac";
import {
  adminRoleUpdateSchema,
  profileUpdateSchema,
} from "@/lib/auth/validation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  preferencesUpdateSchema,
  profileIdentitySchema,
} from "@/lib/workspace/validation";

export interface WorkspaceActionState {
  status: "idle" | "error" | "success";
  message: string;
  fieldErrors?: Record<string, string[]>;
}

function getStringField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function getBooleanField(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  return value === "true" || value === "on" || value === "1";
}

export async function updateProfileAction(
  _prevState: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const parsed = profileUpdateSchema.safeParse({
    fullName: getStringField(formData, "fullName"),
    organization: getStringField(formData, "organization"),
    theme: getStringField(formData, "theme") || "dark",
    reducedMotion: getBooleanField(formData, "reducedMotion"),
    defaultExportFormat:
      getStringField(formData, "defaultExportFormat") || "json",
    emailNotifications: getBooleanField(formData, "emailNotifications"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please review the profile fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      status: "error",
      message: "Supabase is not configured for this environment.",
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      status: "error",
      message: "Authentication required.",
    };
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      organization: parsed.data.organization,
    })
    .eq("id", user.id);

  if (profileError) {
    return {
      status: "error",
      message: profileError.message,
    };
  }

  const { error: prefsError } = await supabase.from("user_preferences").upsert(
    {
      user_id: user.id,
      theme: parsed.data.theme,
      reduced_motion: parsed.data.reducedMotion,
      default_export_format: parsed.data.defaultExportFormat,
      email_notifications: parsed.data.emailNotifications,
    },
    { onConflict: "user_id" },
  );

  if (prefsError) {
    return {
      status: "error",
      message: prefsError.message,
    };
  }

  try {
    await supabase.rpc("record_activity", {
      p_action: "profile.updated",
      p_resource_type: "profiles",
      p_resource_id: user.id,
      p_metadata: {},
    });
  } catch {
    // Non-blocking audit log.
  }

  revalidatePath("/profile");
  revalidatePath("/dashboard");

  return {
    status: "success",
    message: "Profile and workspace preferences saved.",
  };
}

export async function adminUpdateUserRoleAction(
  _prevState: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const parsed = adminRoleUpdateSchema.safeParse({
    targetUserId: getStringField(formData, "targetUserId"),
    role: getStringField(formData, "role"),
    isActive: getBooleanField(formData, "isActive"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Invalid role assignment request.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      status: "error",
      message: "Supabase is not configured for this environment.",
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      status: "error",
      message: "Authentication required.",
    };
  }

  const { data: actorProfile, error: actorError } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (
    actorError ||
    !actorProfile ||
    !actorProfile.is_active ||
    !canManageUserRoles(actorProfile.role)
  ) {
    return {
      status: "error",
      message: "Forbidden: active administrator privileges are required.",
    };
  }

  const { error: updateError } = await supabase
    .from("profiles")
    .update({
      role: parsed.data.role,
      is_active: parsed.data.isActive,
    })
    .eq("id", parsed.data.targetUserId);

  if (updateError) {
    return {
      status: "error",
      message: updateError.message,
    };
  }

  try {
    await supabase.rpc("record_activity", {
      p_action: "admin.user_role_updated",
      p_resource_type: "profiles",
      p_resource_id: parsed.data.targetUserId,
      p_metadata: {
        role: parsed.data.role,
        is_active: parsed.data.isActive,
      },
    });
  } catch {
    // Non-blocking audit log.
  }

  revalidatePath("/dashboard");

  return {
    status: "success",
    message: "User role and account status updated.",
  };
}

export async function updateProfileIdentityAction(
  _prevState: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const parsed = profileIdentitySchema.safeParse({
    fullName: getStringField(formData, "fullName"),
    organization: getStringField(formData, "organization"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please review the identity fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      status: "error",
      message: "Supabase is not configured for this environment.",
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      status: "error",
      message: "Authentication required.",
    };
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      organization: parsed.data.organization,
    })
    .eq("id", user.id);

  if (profileError) {
    return {
      status: "error",
      message: profileError.message,
    };
  }

  try {
    await supabase.rpc("record_activity", {
      p_action: "profile.identity_updated",
      p_resource_type: "profiles",
      p_resource_id: user.id,
      p_metadata: {},
    });
  } catch {
    // Non-blocking audit log.
  }

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  revalidatePath("/workspace");

  return {
    status: "success",
    message: "Profile identity saved.",
  };
}

export async function updatePreferencesAction(
  _prevState: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const parsed = preferencesUpdateSchema.safeParse({
    theme: getStringField(formData, "theme") || "dark",
    reducedMotion: getBooleanField(formData, "reducedMotion"),
    stereoViewEnabled: getBooleanField(formData, "stereoViewEnabled"),
    defaultExportFormat:
      getStringField(formData, "defaultExportFormat") || "json",
    emailNotifications: getBooleanField(formData, "emailNotifications"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please review the preferences fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      status: "error",
      message: "Supabase is not configured for this environment.",
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      status: "error",
      message: "Authentication required.",
    };
  }

  const { error: prefsError } = await supabase.from("user_preferences").upsert(
    {
      user_id: user.id,
      theme: parsed.data.theme,
      reduced_motion: parsed.data.reducedMotion,
      stereo_view_enabled: parsed.data.stereoViewEnabled,
      default_export_format: parsed.data.defaultExportFormat,
      email_notifications: parsed.data.emailNotifications,
    },
    { onConflict: "user_id" },
  );

  if (prefsError) {
    return {
      status: "error",
      message: prefsError.message,
    };
  }

  try {
    await supabase.rpc("record_activity", {
      p_action: "preferences.updated",
      p_resource_type: "user_preferences",
      p_resource_id: user.id,
      p_metadata: { theme: parsed.data.theme },
    });
  } catch {
    // Non-blocking audit log.
  }

  revalidatePath("/settings");
  revalidatePath("/profile");
  revalidatePath("/dashboard");

  return {
    status: "success",
    message: "Workspace preferences saved.",
  };
}
