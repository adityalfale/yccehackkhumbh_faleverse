"use client";

import { useActionState } from "react";
import { Loader2, Mail } from "lucide-react";
import {
  forgotPasswordAction,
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

export function ForgotPasswordForm({
  supabaseConfigured,
}: {
  supabaseConfigured: boolean;
}) {
  const [state, formAction, isPending] = useActionState(
    forgotPasswordAction,
    INITIAL_STATE,
  );
  const emailError = state.fieldErrors?.email?.[0];

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <AuthFeedback status={state.status} message={state.message} />

      <div className="space-y-1.5">
        <Label htmlFor="forgot-email">Registered email address</Label>
        <Input
          id="forgot-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="researcher@institution.org"
          required
          disabled={!supabaseConfigured || isPending}
          aria-invalid={Boolean(emailError)}
          aria-describedby={emailError ? "forgot-email-error" : undefined}
        />
        {emailError ? (
          <p id="forgot-email-error" className="text-xs text-red-300">
            {emailError}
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
            Sending reset link...
          </>
        ) : (
          <>
            <Mail className="size-4" aria-hidden="true" />
            Send password reset link
          </>
        )}
      </Button>
    </form>
  );
}
