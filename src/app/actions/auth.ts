"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  sanitizeRedirectPath,
} from "@/lib/auth/validation";
import {
  DEMO_SESSION_COOKIE,
  demoLoginSchema,
  serializeDemoSessionCookie,
} from "@/lib/demo/session";
import { isDemoModeEnabled, resolveAppOrigin } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface AuthActionState {
  status: "idle" | "error" | "success";
  message: string;
  fieldErrors?: Record<string, string[]>;
}

function getStringField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

async function resolveCurrentOrigin(): Promise<string> {
  const headerStore = await headers();
  const originHeader = headerStore.get("origin") ?? undefined;
  const host = headerStore.get("host");
  const proto = headerStore.get("x-forwarded-proto") ?? "https";
  const inferred = originHeader ?? (host ? `${proto}://${host}` : undefined);
  return resolveAppOrigin(inferred);
}

export async function signInAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: getStringField(formData, "email"),
    password: getStringField(formData, "password"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please review the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      status: "error",
      message:
        "Supabase authentication is not configured for this environment yet.",
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return {
      status: "error",
      message: error.message,
    };
  }

  if (data.user) {
    try {
      await supabase.rpc("record_activity", {
        p_action: "auth.signed_in",
        p_resource_type: "profiles",
        p_resource_id: data.user.id,
        p_metadata: {},
      });
    } catch {
      // Activity logging must not block sign-in if migrations are pending.
    }
  }

  const destination = sanitizeRedirectPath(
    getStringField(formData, "redirectTo"),
    "/dashboard",
  );
  redirect(destination);
}

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = registerSchema.safeParse({
    fullName: getStringField(formData, "fullName"),
    organization: getStringField(formData, "organization"),
    email: getStringField(formData, "email"),
    role: getStringField(formData, "role"),
    password: getStringField(formData, "password"),
    confirmPassword: getStringField(formData, "confirmPassword"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please correct the registration fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      status: "error",
      message:
        "Supabase authentication is not configured for this environment yet.",
    };
  }

  const appOrigin = await resolveCurrentOrigin();

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${appOrigin}/auth/callback?next=/dashboard`,
      data: {
        full_name: parsed.data.fullName,
        organization: parsed.data.organization,
        requested_role: parsed.data.role,
      },
    },
  });

  if (error) {
    return {
      status: "error",
      message: error.message,
    };
  }

  if (
    data.user &&
    Array.isArray(data.user.identities) &&
    data.user.identities.length === 0
  ) {
    return {
      status: "error",
      message:
        "An account with this email already exists. Try signing in or resetting your password.",
    };
  }

  if (data.session) {
    redirect("/dashboard");
  }

  return {
    status: "success",
    message:
      "Registration submitted. Check your inbox for a verification link before signing in.",
  };
}

export async function forgotPasswordAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: getStringField(formData, "email"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Enter a valid email address.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      status: "error",
      message:
        "Supabase authentication is not configured for this environment yet.",
    };
  }

  const appOrigin = await resolveCurrentOrigin();

  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    {
      redirectTo: `${appOrigin}/auth/callback?next=/reset-password`,
    },
  );

  if (error) {
    return {
      status: "error",
      message: error.message,
    };
  }

  return {
    status: "success",
    message:
      "If an account exists for that email, a password reset link has been sent.",
  };
}

export async function resetPasswordAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = resetPasswordSchema.safeParse({
    password: getStringField(formData, "password"),
    confirmPassword: getStringField(formData, "confirmPassword"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please review the password requirements.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      status: "error",
      message:
        "Supabase authentication is not configured for this environment yet.",
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      status: "error",
      message:
        "No active password recovery session was found. Request a fresh reset link.",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return {
      status: "error",
      message: error.message,
    };
  }

  try {
    await supabase.rpc("record_activity", {
      p_action: "auth.password_updated",
      p_resource_type: "profiles",
      p_resource_id: user.id,
      p_metadata: {},
    });
  } catch {
    // Non-blocking audit log.
  }

  return {
    status: "success",
    message: "Your password has been updated. You can now continue to your workspace.",
  };
}

export async function enterDemoModeAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!isDemoModeEnabled()) {
    return {
      status: "error",
      message: "Hackathon Demo Mode is disabled in this environment.",
    };
  }

  const parsed = demoLoginSchema.safeParse({
    fullName: getStringField(formData, "fullName"),
    email: getStringField(formData, "email"),
    role: getStringField(formData, "role"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Please enter a valid name, email address, and demo role.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      return {
        status: "error",
        message:
          "An authenticated BioScope account is already active. Sign out before entering Demo Mode.",
      };
    }
  }

  const demoSession = {
    sessionId: `demo-${crypto.randomUUID()}`,
    fullName: parsed.data.fullName,
    email: parsed.data.email,
    role: parsed.data.role,
    createdAt: new Date().toISOString(),
  };

  const cookieStore = await cookies();
  cookieStore.set(
    DEMO_SESSION_COOKIE,
    serializeDemoSessionCookie(demoSession),
    {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 12,
    },
  );

  const destination = sanitizeRedirectPath(
    getStringField(formData, "redirectTo"),
    "/dashboard",
  );
  redirect(destination);
}

export async function signOutAction(): Promise<never> {
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_SESSION_COOKIE);

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      try {
        await supabase.rpc("record_activity", {
          p_action: "auth.signed_out",
          p_resource_type: "profiles",
          p_resource_id: user.id,
          p_metadata: {},
        });
      } catch {
        // Non-blocking audit log.
      }
    }

    await supabase.auth.signOut();
  }

  redirect("/login?loggedOut=1");
}
