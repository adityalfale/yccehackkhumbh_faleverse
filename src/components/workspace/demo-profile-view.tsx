"use client";

import { Save, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { signOutAction } from "@/app/actions/auth";
import { AuthFeedback } from "@/components/auth/auth-feedback";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDemoWorkspace } from "@/hooks/use-demo-workspace";
import type { DemoSession } from "@/lib/demo/session";
import { updateDemoProfileInStorage } from "@/lib/demo/storage";
import { profileIdentitySchema } from "@/lib/workspace/validation";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/types/auth";

export function DemoProfileView({ demoSession }: { demoSession: DemoSession }) {
  const { workspace } = useDemoWorkspace(demoSession);
  const [feedback, setFeedback] = useState<{
    status: "idle" | "error" | "success";
    message: string;
  }>({ status: "idle", message: "" });

  const displayName = workspace?.fullName || demoSession.fullName;
  const organization = workspace?.organization ?? "Nipah Public Health Demo Lab";

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const parsed = profileIdentitySchema.safeParse({
      fullName: String(formData.get("fullName") ?? ""),
      organization: String(formData.get("organization") ?? ""),
    });

    if (!parsed.success) {
      setFeedback({
        status: "error",
        message:
          parsed.error.flatten().fieldErrors.fullName?.[0] ??
          "Invalid profile fields.",
      });
      return;
    }

    updateDemoProfileInStorage(
      demoSession,
      parsed.data.fullName,
      parsed.data.organization,
    );
    setFeedback({
      status: "success",
      message: "Profile updated locally.",
    });
  }

  return (
    <DashboardShell
      pageTitle="Profile"
      pageSubtitle="Manage your research identity and inspect your assigned role"
      userEmail={demoSession.email}
      userName={displayName}
      role={demoSession.role}
      reducedMotion={workspace?.preferences.reduced_motion ?? false}
      isDemoMode
      demoSession={demoSession}
    >
      <Card className="border-teal-400/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="size-4 text-teal-300" aria-hidden="true" />
            Assigned Role &amp; Standing
          </CardTitle>
          <CardDescription>
            Demo accounts operate locally and cannot hold Administrator
            privileges.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="teal">{ROLE_LABELS[demoSession.role]}</Badge>
            </div>
            <p className="text-xs text-slate-400">
              {ROLE_DESCRIPTIONS[demoSession.role]}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/settings"
              className="inline-flex h-9 items-center rounded-lg border border-cyan-400/25 bg-[#081224] px-3.5 text-xs font-medium text-slate-100 hover:bg-cyan-400/10"
            >
              Open Settings
            </Link>
            <form action={signOutAction}>
              <Button type="submit" variant="outline" size="sm">
                Logout
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>

      <Card className="border-cyan-400/15">
        <CardHeader>
          <CardTitle className="text-base">Demo Display Identity</CardTitle>
          <CardDescription>
            Updates persist locally for this demo session across refreshes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4" noValidate>
            <AuthFeedback status={feedback.status} message={feedback.message} />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="demo-profile-email">
                  Display email (unverified)
                </Label>
                <Input
                  id="demo-profile-email"
                  type="email"
                  value={demoSession.email}
                  disabled
                  aria-readonly="true"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="demo-profile-name">Full name</Label>
                <Input
                  id="demo-profile-name"
                  name="fullName"
                  type="text"
                  key={displayName}
                  defaultValue={displayName}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="demo-profile-org">Organization or lab</Label>
              <Input
                id="demo-profile-org"
                name="organization"
                type="text"
                key={organization}
                defaultValue={organization}
              />
            </div>

            <Button
              type="submit"
              className="h-10 bg-cyan-400 px-5 font-semibold text-slate-950 hover:bg-cyan-300"
            >
              <Save className="size-4" aria-hidden="true" />
              Save demo profile
            </Button>
          </form>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
