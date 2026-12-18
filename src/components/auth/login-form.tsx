"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2, LogIn } from "lucide-react";
import { signInAction, type AuthActionState } from "@/app/actions/auth";
import { AuthFeedback } from "@/components/auth/auth-feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const INITIAL_STATE: AuthActionState = {
  status: "idle",
  message: "",
};

interface LoginFormProps {
  supabaseConfigured: boolean;
  redirectTo: string;
  noticeMessage?: string | null;
  noticeKind?: "info" | "error";
}

export function LoginForm({
  supabaseConfigured,
  redirectTo,
  noticeMessage = null,
  noticeKind = "info",
}: LoginFormProps) {
  const [state, formAction, isPending] = useActionState(
    signInAction,
    INITIAL_STATE,
  );

  const emailError = state.fieldErrors?.email?.[0];
  const passwordError = state.fieldErrors?.password?.[0];

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <input type="hidden" name="redirectTo" value={redirectTo} />

      {state.status !== "idle" ? (
        <AuthFeedback status={state.status} message={state.message} />
      ) : noticeMessage ? (
        <AuthFeedback status={noticeKind} message={noticeMessage} />
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="login-email">Work or institutional email</Label>
        <Input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="researcher@institution.org"
          required
          disabled={!supabaseConfigured || isPending}
          aria-invalid={Boolean(emailError)}
          aria-describedby={emailError ? "login-email-error" : undefined}
        />
        {emailError ? (
          <p id="login-email-error" className="text-xs text-red-300">
            {emailError}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="login-password">Password</Label>
          <Link
            href="/forgot-password"
            className="text-xs text-cyan-300 hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <Input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          disabled={!supabaseConfigured || isPending}
          aria-invalid={Boolean(passwordError)}
          aria-describedby={passwordError ? "login-password-error" : undefined}
        />
        {passwordError ? (
          <p id="login-password-error" className="text-xs text-red-300">
            {passwordError}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        disabled={!supabaseConfigured || isPending}
        className="h-10 w-full bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300"
      >
        {isPending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Signing in...
          </>
        ) : (
          <>
            <LogIn className="size-4" aria-hidden="true" />
            Sign in to BioScope
          </>
        )}
      </Button>
    </form>
  );
}
