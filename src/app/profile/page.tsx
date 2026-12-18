import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { signOutAction } from "@/app/actions/auth";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PageLoading } from "@/components/layout/page-loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DemoProfileView } from "@/components/workspace/demo-profile-view";
import { ProfileIdentityForm } from "@/components/workspace/profile-identity-form";
import { requireAuthenticatedContext } from "@/lib/auth/server";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/types/auth";

async function ProfileContent() {
  const context = await requireAuthenticatedContext("/profile");
  if (context.isDemoMode && context.demoSession) {
    return <DemoProfileView demoSession={context.demoSession} />;
  }
  if (!context.user) {
    return null;
  }

  const { user, profile, preferences } = context;
  const role = profile?.role ?? null;

  return (
    <DashboardShell
      pageTitle="Profile"
      pageSubtitle="Manage your account identity and inspect your assigned role"
      userEmail={user.email ?? ""}
      userName={profile?.full_name ?? null}
      role={role}
      reducedMotion={preferences?.reduced_motion ?? false}
    >
      <Card className="border-cyan-400/15">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="size-4 text-teal-300" aria-hidden="true" />
            Assigned Role &amp; Account Status
          </CardTitle>
          <CardDescription>
            Roles are enforced at the database layer and can only be modified by
            an active Administrator.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {role ? (
                <Badge variant="teal">{ROLE_LABELS[role]}</Badge>
              ) : (
                <Badge variant="amber">Profile pending migration</Badge>
              )}
              {profile ? (
                <Badge variant={profile.is_active ? "cyan" : "destructive"}>
                  {profile.is_active ? "Active" : "Suspended"}
                </Badge>
              ) : null}
            </div>
            <p className="text-xs text-slate-400">
              {role
                ? ROLE_DESCRIPTIONS[role]
                : "Apply the Supabase SQL migration to provision user profiles."}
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
          <CardTitle className="text-base">Personal Identity</CardTitle>
          <CardDescription>
            Changes persist to your Supabase profile record.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileIdentityForm email={user.email ?? ""} profile={profile} />
        </CardContent>
      </Card>
    </DashboardShell>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageLoading label="Loading profile..." />}>
      <ProfileContent />
    </Suspense>
  );
}
