"use client";

import { Save, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { signOutAction } from "@/app/actions/auth";
import { AuthFeedback } from "@/components/auth/auth-feedback";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useDemoWorkspace } from "@/hooks/use-demo-workspace";
import type { DemoSession } from "@/lib/demo/session";
import {
  clearDemoWorkspaceData,
  updateDemoPreferencesInStorage,
} from "@/lib/demo/storage";
import { preferencesUpdateSchema } from "@/lib/workspace/validation";

export function DemoSettingsView({ demoSession }: { demoSession: DemoSession }) {
  const { workspace } = useDemoWorkspace(demoSession);
  const [feedback, setFeedback] = useState<{
    status: "idle" | "error" | "success";
    message: string;
  }>({ status: "idle", message: "" });

  const displayName = workspace?.fullName || demoSession.fullName;
  const prefs = workspace?.preferences;

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const parsed = preferencesUpdateSchema.safeParse({
      theme: String(formData.get("theme") ?? "dark"),
      reducedMotion: formData.get("reducedMotion") === "true",
      stereoViewEnabled: formData.get("stereoViewEnabled") === "true",
      defaultExportFormat: String(formData.get("defaultExportFormat") ?? "json"),
      emailNotifications: formData.get("emailNotifications") === "true",
    });

    if (!parsed.success) {
      setFeedback({
        status: "error",
        message: "Please review your demo preferences.",
      });
      return;
    }

    updateDemoPreferencesInStorage(demoSession, {
      theme: parsed.data.theme,
      reduced_motion: parsed.data.reducedMotion,
      stereo_view_enabled: parsed.data.stereoViewEnabled,
      default_export_format: parsed.data.defaultExportFormat,
      email_notifications: parsed.data.emailNotifications,
    });
    setFeedback({
      status: "success",
      message: "Demo preferences saved locally.",
    });
  }

  function handleClearData() {
    clearDemoWorkspaceData(demoSession);
    setFeedback({
      status: "success",
      message: "Cleared all local demo projects, logs, and preference overrides.",
    });
  }

  return (
    <DashboardShell
      pageTitle="Settings"
      pageSubtitle="Demo Mode • Browser-persisted preferences"
      userEmail={demoSession.email}
      userName={displayName}
      role={demoSession.role}
      reducedMotion={prefs?.reduced_motion ?? false}
      isDemoMode
      demoSession={demoSession}
    >
      <Card className="border-cyan-400/15">
        <CardHeader>
          <CardTitle className="text-base">Demo Workspace Preferences</CardTitle>
          <CardDescription>
            Stored in localStorage for your isolated demo session across page
            refreshes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-5" noValidate>
            <AuthFeedback status={feedback.status} message={feedback.message} />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="demo-settings-theme">Theme preference</Label>
                <select
                  id="demo-settings-theme"
                  name="theme"
                  key={prefs?.theme ?? "dark"}
                  defaultValue={prefs?.theme ?? "dark"}
                  className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-sm text-foreground focus-visible:border-cyan-400 focus-visible:outline-none"
                >
                  <option value="dark">Deep Navy (BioScope Default)</option>
                  <option value="system">System Preference</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="demo-settings-export">
                  Default export format
                </Label>
                <select
                  id="demo-settings-export"
                  name="defaultExportFormat"
                  key={prefs?.default_export_format ?? "json"}
                  defaultValue={prefs?.default_export_format ?? "json"}
                  className="flex h-10 w-full rounded-lg border border-input bg-[#081224]/90 px-3 text-sm text-foreground focus-visible:border-cyan-400 focus-visible:outline-none"
                >
                  <option value="json">JSON</option>
                  <option value="csv">CSV</option>
                </select>
              </div>
            </div>

            <div className="space-y-3">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-cyan-400/15 bg-[#081224]/70 p-3.5 text-xs text-slate-200">
                <input
                  type="checkbox"
                  name="reducedMotion"
                  value="true"
                  key={`rm-${String(prefs?.reduced_motion ?? false)}`}
                  defaultChecked={prefs?.reduced_motion ?? false}
                  className="size-4 accent-cyan-400"
                />
                <span>Reduced motion animations</span>
              </label>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-cyan-400/15 bg-[#081224]/70 p-3.5 text-xs text-slate-200">
                <input
                  type="checkbox"
                  name="stereoViewEnabled"
                  value="true"
                  key={`sv-${String(prefs?.stereo_view_enabled ?? false)}`}
                  defaultChecked={prefs?.stereo_view_enabled ?? false}
                  className="size-4 accent-cyan-400"
                />
                <span>Optional smartphone stereo viewing readiness</span>
              </label>
            </div>

            <Button
              type="submit"
              className="h-10 bg-cyan-400 px-5 font-semibold text-slate-950 hover:bg-cyan-300"
            >
              <Save className="size-4" aria-hidden="true" />
              Save demo preferences
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-amber-400/20">
        <CardHeader>
          <CardTitle className="text-base">Demo Session Controls</CardTitle>
          <CardDescription>
            Clear browser-stored demo data or log out to return to the login
            page.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClearData}
            className="border-amber-400/30 text-amber-200 hover:bg-amber-500/10"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            Clear demo data
          </Button>
          <form action={signOutAction}>
            <Button type="submit" variant="destructive" size="sm">
              Logout from Demo Mode
            </Button>
          </form>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
