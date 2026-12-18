"use client";

import Link from "next/link";
import { useActionState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import {
  resetPasswordAction,
  type AuthActionState,
} from "@/app/actions/auth";
import { AuthFeedback } from "@/components/auth/auth-feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const INITIAL_STATE: AuthActionState = {
  status: "idle",
  message: "",
};

interface ResetPasswordFormProps {
  supabaseConfigured: boolean;
  hasRecoverySession: boolean;
}

export function ResetPasswordForm({
  supabaseConfigured,
  hasRecoverySession,
}: ResetPasswordFormProps) {
  const [state, formAction, isPending] = useActionState(
    resetPasswordAction,
    INITIAL_STATE,
  );
  const passwordError = state.fieldErrors?.password?.[0];
  const confirmPasswordError = state.fieldErrors?.confirmPassword?.[0];

  if (supabaseConfigured && !hasRecoverySession) {
    return (
      <div className="space-y-4">
        <AuthFeedback
          status="info"
          message="No active recovery session detected. Open the password reset link from your email or request a new one."
        />
        <Link
          href="/forgot-password"
          className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-cyan-400 px-4 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300"
        >
          Request password reset link
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <AuthFeedback status={state.status} message={state.message} />

      <div className="space-y-1.5">
        <Label htmlFor="reset-password">New password</Label>
        <Input
          id="reset-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          disabled={!supabaseConfigured || isPending}
          aria-invalid={Boolean(passwordError)}
          aria-describedby={passwordError ? "reset-password-error" : undefined}
        />
        {passwordError ? (
          <p id="reset-password-error" className="text-xs text-red-300">
            {passwordError}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reset-confirm-password">Confirm new password</Label>
        <Input
          id="reset-confirm-password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          disabled={!supabaseConfigured || isPending}
          aria-invalid={Boolean(confirmPasswordError)}
          aria-describedby={
            confirmPasswordError ? "reset-confirm-error" : undefined
          }
        />
        {confirmPasswordError ? (
          <p id="reset-confirm-error" className="text-xs text-red-300">
            {confirmPasswordError}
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
            Updating password...
          </>
        ) : (
          <>
            <KeyRound className="size-4" aria-hidden="true" />
            Update password
          </>
        )}
      </Button>

      {state.status === "success" ? (
        <div className="pt-1 text-center">
          <Link
            href="/dashboard"
            className="text-xs font-medium text-cyan-300 hover:underline"
          >
            Continue to dashboard
          </Link>
        </div>
      ) : null}
    </form>
  );
}
