"use client";

import { useActionState, useState } from "react";
import { Loader2, UserPlus } from "lucide-react";
import { registerAction, type AuthActionState } from "@/app/actions/auth";
import { AuthFeedback } from "@/components/auth/auth-feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  SELF_REGISTER_ROLES,
  type SelfRegisterRole,
} from "@/types/auth";

const INITIAL_STATE: AuthActionState = {
  status: "idle",
  message: "",
};

interface RegisterFormProps {
  supabaseConfigured: boolean;
}

export function RegisterForm({ supabaseConfigured }: RegisterFormProps) {
  const [state, formAction, isPending] = useActionState(
    registerAction,
    INITIAL_STATE,
  );
  const [selectedRole, setSelectedRole] =
    useState<SelfRegisterRole>("researcher");

  const fullNameError = state.fieldErrors?.fullName?.[0];
  const organizationError = state.fieldErrors?.organization?.[0];
  const emailError = state.fieldErrors?.email?.[0];
  const roleError = state.fieldErrors?.role?.[0];
  const passwordError = state.fieldErrors?.password?.[0];
  const confirmPasswordError = state.fieldErrors?.confirmPassword?.[0];

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <AuthFeedback status={state.status} message={state.message} />

      <div className="space-y-1.5">
        <Label htmlFor="register-full-name">Full name</Label>
        <Input
          id="register-full-name"
          name="fullName"
          type="text"
          autoComplete="name"
          placeholder="Dr. Aarav Sharma"
          required
          disabled={!supabaseConfigured || isPending}
          aria-invalid={Boolean(fullNameError)}
          aria-describedby={fullNameError ? "register-name-error" : undefined}
        />
        {fullNameError ? (
          <p id="register-name-error" className="text-xs text-red-300">
            {fullNameError}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="register-organization">
          Organization or lab <span className="text-slate-400">(optional)</span>
        </Label>
        <Input
          id="register-organization"
          name="organization"
          type="text"
          autoComplete="organization"
          placeholder="Anatomy & Public Health Lab"
          disabled={!supabaseConfigured || isPending}
          aria-invalid={Boolean(organizationError)}
        />
        {organizationError ? (
          <p className="text-xs text-red-300">{organizationError}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="register-email">Email address</Label>
        <Input
          id="register-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="researcher@institution.org"
          required
          disabled={!supabaseConfigured || isPending}
          aria-invalid={Boolean(emailError)}
          aria-describedby={emailError ? "register-email-error" : undefined}
        />
        {emailError ? (
          <p id="register-email-error" className="text-xs text-red-300">
            {emailError}
          </p>
        ) : null}
      </div>

      <fieldset className="space-y-2">
        <legend className="text-xs font-medium tracking-wide text-slate-200">
          Workspace role
        </legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {SELF_REGISTER_ROLES.map((roleOption) => {
            const active = selectedRole === roleOption;
            return (
              <label
                key={roleOption}
                className={`flex cursor-pointer flex-col gap-1 rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? "border-cyan-400/60 bg-cyan-400/10 text-slate-100"
                    : "border-cyan-400/15 bg-[#081224]/80 text-slate-300 hover:border-cyan-400/35"
                }`}
              >
                <span className="flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="radio"
                    name="role"
                    value={roleOption}
                    checked={active}
                    onChange={() => setSelectedRole(roleOption)}
                    disabled={!supabaseConfigured || isPending}
                    className="accent-cyan-400"
                  />
                  {ROLE_LABELS[roleOption]}
                </span>
                <span className="text-[11px] leading-snug text-slate-400">
                  {ROLE_DESCRIPTIONS[roleOption]}
                </span>
              </label>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-400">
          Administrator privileges cannot be self-assigned and require approval
          by an existing Administrator.
        </p>
        {roleError ? <p className="text-xs text-red-300">{roleError}</p> : null}
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="register-password">Password</Label>
          <Input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            disabled={!supabaseConfigured || isPending}
            aria-invalid={Boolean(passwordError)}
            aria-describedby={
              passwordError ? "register-password-error" : undefined
            }
          />
          {passwordError ? (
            <p id="register-password-error" className="text-xs text-red-300">
              {passwordError}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-confirm-password">Confirm password</Label>
          <Input
            id="register-confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            disabled={!supabaseConfigured || isPending}
            aria-invalid={Boolean(confirmPasswordError)}
            aria-describedby={
              confirmPasswordError ? "register-confirm-error" : undefined
            }
          />
          {confirmPasswordError ? (
            <p id="register-confirm-error" className="text-xs text-red-300">
              {confirmPasswordError}
            </p>
          ) : null}
        </div>
      </div>
      <p className="text-[11px] text-slate-400">
        Minimum 8 characters including at least one letter and one number.
      </p>

      <Button
        type="submit"
        disabled={!supabaseConfigured || isPending}
        className="h-10 w-full bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300"
      >
        {isPending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Creating account...
          </>
        ) : (
          <>
            <UserPlus className="size-4" aria-hidden="true" />
            Create BioScope account
          </>
        )}
      </Button>
    </form>
  );
}
