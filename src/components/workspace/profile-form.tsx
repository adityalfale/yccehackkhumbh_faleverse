"use client";

import { useActionState } from "react";
import { Loader2, Save } from "lucide-react";
import {
  updateProfileAction,
  type WorkspaceActionState,
} from "@/app/actions/workspace";
import { AuthFeedback } from "@/components/auth/auth-feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ProfileRow, UserPreferencesRow } from "@/types/database";

const INITIAL_STATE: WorkspaceActionState = {
  status: "idle",
  message: "",
};

interface ProfileFormProps {
  email: string;
  profile: ProfileRow | null;
  preferences: UserPreferencesRow | null;
}

export function ProfileForm({
  email,
  profile,
  preferences,
}: ProfileFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateProfileAction,
    INITIAL_STATE,
  );

  const fullNameError = state.fieldErrors?.fullName?.[0];
  const organizationError = state.fieldErrors?.organization?.[0];

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <AuthFeedback status={state.status} message={state.message} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="profile-email">Account email</Label>
          <Input
            id="profile-email"
            type="email"
            value={email}
            disabled
            aria-readonly="true"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="profile-full-name">Full name</Label>
          <Input
            id="profile-full-name"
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
        <Label htmlFor="profile-organization">Organization or lab</Label>
        <Input
          id="profile-organization"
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="profile-theme">Interface theme</Label>
          <select
            id="profile-theme"
            name="theme"
            defaultValue={preferences?.theme ?? "dark"}
            disabled={!profile || isPending}
            className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-sm text-foreground focus-visible:border-cyan-400 focus-visible:ring-3 focus-visible:ring-cyan-400/20 focus-visible:outline-none"
          >
            <option value="dark">Dark Navy (Default)</option>
            <option value="system">System Preference</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="profile-export-format">Default export format</Label>
          <select
            id="profile-export-format"
            name="defaultExportFormat"
            defaultValue={preferences?.default_export_format ?? "json"}
            disabled={!profile || isPending}
            className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-sm text-foreground focus-visible:border-cyan-400 focus-visible:ring-3 focus-visible:ring-cyan-400/20 focus-visible:outline-none"
          >
            <option value="json">JSON</option>
            <option value="csv">CSV</option>
          </select>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-cyan-400/15 bg-[#081224]/70 p-3 text-xs text-slate-200">
          <input
            type="checkbox"
            name="reducedMotion"
            value="true"
            defaultChecked={preferences?.reduced_motion ?? false}
            disabled={!profile || isPending}
            className="size-4 accent-cyan-400"
          />
          <span>Prefer reduced motion animations</span>
        </label>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-cyan-400/15 bg-[#081224]/70 p-3 text-xs text-slate-200">
          <input
            type="checkbox"
            name="emailNotifications"
            value="true"
            defaultChecked={preferences?.email_notifications ?? true}
            disabled={!profile || isPending}
            className="size-4 accent-cyan-400"
          />
          <span>Receive account & report authorization alerts</span>
        </label>
      </div>

      <Button
        type="submit"
        disabled={!profile || isPending}
        className="h-10 bg-cyan-400 px-5 font-semibold text-slate-950 hover:bg-cyan-300"
      >
        {isPending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Saving changes...
          </>
        ) : (
          <>
            <Save className="size-4" aria-hidden="true" />
            Save profile & preferences
          </>
        )}
      </Button>
    </form>
  );
}
