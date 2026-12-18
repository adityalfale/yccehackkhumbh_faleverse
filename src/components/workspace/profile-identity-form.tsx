"use client";

import { useActionState } from "react";
import { Loader2, Save } from "lucide-react";
import {
  updateProfileIdentityAction,
  type WorkspaceActionState,
} from "@/app/actions/workspace";
import { AuthFeedback } from "@/components/auth/auth-feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ProfileRow } from "@/types/database";

const INITIAL_STATE: WorkspaceActionState = {
  status: "idle",
  message: "",
};

export function ProfileIdentityForm({
  email,
  profile,
}: {
  email: string;
  profile: ProfileRow | null;
}) {
  const [state, formAction, isPending] = useActionState(
    updateProfileIdentityAction,
    INITIAL_STATE,
  );

  const fullNameError = state.fieldErrors?.fullName?.[0];
  const organizationError = state.fieldErrors?.organization?.[0];

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <AuthFeedback status={state.status} message={state.message} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="identity-email">Account email</Label>
          <Input
            id="identity-email"
            type="email"
            value={email}
            disabled
            aria-readonly="true"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="identity-full-name">Full name</Label>
          <Input
            id="identity-full-name"
            name="fullName"
            type="text"
            defaultValue={profile?.full_name ?? ""}
            required
            disabled={!profile || isPending}
            aria-invalid={Boolean(fullNameError)}
          />
          {fullNameError ? (
            <p className="text-xs text-red-300">{fullNameError}</p>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="identity-organization">Organization or lab</Label>
        <Input
          id="identity-organization"
          name="organization"
          type="text"
          defaultValue={profile?.organization ?? ""}
          disabled={!profile || isPending}
          aria-invalid={Boolean(organizationError)}
        />
        {organizationError ? (
          <p className="text-xs text-red-300">{organizationError}</p>
        ) : null}
      </div>

      <Button
        type="submit"
        disabled={!profile || isPending}
        className="h-10 bg-cyan-400 px-5 font-semibold text-slate-950 hover:bg-cyan-300"
      >
        {isPending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Saving identity...
          </>
        ) : (
          <>
            <Save className="size-4" aria-hidden="true" />
            Save profile
          </>
        )}
      </Button>
    </form>
  );
}
