import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { signOutAction } from "@/app/actions/auth";
import { BioScopeHeader } from "@/components/layout/bioscope-header";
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
import { ProfileForm } from "@/components/workspace/profile-form";
import { requireAuthenticatedContext } from "@/lib/auth/server";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/types/auth";

async function ProfileContent() {
  const { user, profile, preferences } =
    await requireAuthenticatedContext("/profile");
  const role = profile?.role ?? null;

  return (
    <div className="flex min-h-screen flex-col">
      <BioScopeHeader
        authenticated
        userEmail={user.email ?? null}
        role={role}
      />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 border-b border-cyan-400/15 pb-5 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
              Account Profile &amp; Preferences
            </h1>
            <p className="text-sm text-slate-400">
              Manage your identity details and BioScope interface preferences.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex h-9 items-center justify-center rounded-lg border border-cyan-400/30 bg-[#0b172c] px-4 text-xs font-medium text-slate-100 hover:bg-cyan-400/10"
          >
            Back to Dashboard
          </Link>
        </div>

        <Card className="border-cyan-400/15">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="size-4 text-teal-300" aria-hidden="true" />
              Assigned Role &amp; Security Standing
            </CardTitle>
            <CardDescription>
              Roles are enforced at the database layer and cannot be changed
              from your personal profile.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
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

            <form action={signOutAction}>
              <Button type="submit" variant="outline" size="sm">
                Sign out
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="border-cyan-400/15">
          <CardHeader>
            <CardTitle className="text-base">Identity &amp; Preferences</CardTitle>
            <CardDescription>
              Updates persist to your Supabase profile and preference records.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProfileForm
              email={user.email ?? ""}
              profile={profile}
              preferences={preferences}
            />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-col">
          <BioScopeHeader />
          <PageLoading label="Loading profile settings..." />
        </div>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
