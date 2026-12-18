import Link from "next/link";
import { Suspense } from "react";
import { signOutAction } from "@/app/actions/auth";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PageLoading } from "@/components/layout/page-loading";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DemoSettingsView } from "@/components/workspace/demo-settings-view";
import { PreferencesForm } from "@/components/workspace/preferences-form";
import { requireAuthenticatedContext } from "@/lib/auth/server";

async function SettingsContent() {
  const context = await requireAuthenticatedContext("/settings");
  if (context.isDemoMode && context.demoSession) {
    return <DemoSettingsView demoSession={context.demoSession} />;
  }
  if (!context.user) {
    return null;
  }

  const { user, profile, preferences } = context;
  const role = profile?.role ?? null;

  return (
    <DashboardShell
      pageTitle="Settings"
      pageSubtitle="Configure theme, reduced motion, and workspace preferences"
      userEmail={user.email ?? ""}
      userName={profile?.full_name ?? null}
      role={role}
      reducedMotion={preferences?.reduced_motion ?? false}
    >
      <Card className="border-cyan-400/15">
        <CardHeader>
          <CardTitle className="text-base">Workspace Preferences</CardTitle>
          <CardDescription>
            Stored in Supabase user_preferences and applied to your BioScope
            sessions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PreferencesForm
            preferences={preferences}
            profileAvailable={Boolean(profile)}
          />
        </CardContent>
      </Card>

      <Card className="border-cyan-400/15">
        <CardHeader>
          <CardTitle className="text-base">Session &amp; Security</CardTitle>
          <CardDescription>
            Manage your authentication session or update your password.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Link
            href="/reset-password"
            className="inline-flex h-9 items-center rounded-lg border border-cyan-400/25 bg-[#081224] px-3.5 text-xs font-medium text-slate-100 hover:bg-cyan-400/10"
          >
            Change password
          </Link>
          <form action={signOutAction}>
            <Button type="submit" variant="destructive" size="sm">
              Sign out of BioScope
            </Button>
          </form>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading settings..." />}>
      <SettingsContent />
    </Suspense>
  );
}
