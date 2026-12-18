"use client";

import { useActionState } from "react";
import { Loader2, Save } from "lucide-react";
import {
  updatePreferencesAction,
  type WorkspaceActionState,
} from "@/app/actions/workspace";
import { AuthFeedback } from "@/components/auth/auth-feedback";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { UserPreferencesRow } from "@/types/database";

const INITIAL_STATE: WorkspaceActionState = {
  status: "idle",
  message: "",
};

export function PreferencesForm({
  preferences,
  profileAvailable,
}: {
  preferences: UserPreferencesRow | null;
  profileAvailable: boolean;
}) {
  const [state, formAction, isPending] = useActionState(
    updatePreferencesAction,
    INITIAL_STATE,
  );

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <AuthFeedback status={state.status} message={state.message} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="settings-theme">Theme preference</Label>
          <select
            id="settings-theme"
            name="theme"
            defaultValue={preferences?.theme ?? "dark"}
            disabled={!profileAvailable || isPending}
            className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-sm text-foreground focus-visible:border-cyan-400 focus-visible:ring-3 focus-visible:ring-cyan-400/20 focus-visible:outline-none"
          >
            <option value="dark">Deep Navy (BioScope Default)</option>
            <option value="system">System Preference</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="settings-export-format">Default export format</Label>
          <select
            id="settings-export-format"
            name="defaultExportFormat"
            defaultValue={preferences?.default_export_format ?? "json"}
            disabled={!profileAvailable || isPending}
            className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-sm text-foreground focus-visible:border-cyan-400 focus-visible:ring-3 focus-visible:ring-cyan-400/20 focus-visible:outline-none"
          >
            <option value="json">JSON (Structured Metadata)</option>
            <option value="csv">CSV (Tabular Aggregate)</option>
          </select>
        </div>
      </div>

      <div className="space-y-3">
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-cyan-400/15 bg-[#081224]/70 p-3.5 text-xs text-slate-200">
          <input
            type="checkbox"
            name="reducedMotion"
            value="true"
            defaultChecked={preferences?.reduced_motion ?? false}
            disabled={!profileAvailable || isPending}
            className="size-4 accent-cyan-400"
          />
          <div>
            <p className="font-medium text-slate-100">Reduced motion</p>
            <p className="text-slate-400">
              Minimize Framer Motion transitions across the dashboard shell.
            </p>
          </div>
        </label>

        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-cyan-400/15 bg-[#081224]/70 p-3.5 text-xs text-slate-200">
          <input
            type="checkbox"
            name="emailNotifications"
            value="true"
            defaultChecked={preferences?.email_notifications ?? true}
            disabled={!profileAvailable || isPending}
            className="size-4 accent-cyan-400"
          />
          <div>
            <p className="font-medium text-slate-100">Email notifications</p>
            <p className="text-slate-400">
              Receive role assignment and report authorization notifications.
            </p>
          </div>
        </label>

        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-cyan-400/15 bg-[#081224]/70 p-3.5 text-xs text-slate-200">
          <input
            type="checkbox"
            name="stereoViewEnabled"
            value="true"
            defaultChecked={preferences?.stereo_view_enabled ?? false}
            disabled={!profileAvailable || isPending}
            className="size-4 accent-cyan-400"
          />
          <div>
            <p className="font-medium text-slate-100">
              Optional smartphone stereo viewing readiness
            </p>
            <p className="text-slate-400">
              Stores preference for upcoming mobile VR anatomy viewing (no VR
              module active yet).
            </p>
          </div>
        </label>
      </div>

      <Button
        type="submit"
        disabled={!profileAvailable || isPending}
        className="h-10 bg-cyan-400 px-5 font-semibold text-slate-950 hover:bg-cyan-300"
      >
        {isPending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Saving preferences...
          </>
        ) : (
          <>
            <Save className="size-4" aria-hidden="true" />
            Save preferences
          </>
        )}
      </Button>
    </form>
  );
}
