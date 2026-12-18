import { ArrowLeft, Lock } from "lucide-react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireAuthenticatedContext } from "@/lib/auth/server";

export async function UpcomingModulePage({
  routePath,
  title,
  description,
}: {
  routePath: string;
  title: string;
  description: string;
}) {
  const { user, profile, preferences, isDemoMode, demoSession } =
    await requireAuthenticatedContext(routePath);

  return (
    <DashboardShell
      pageTitle={title}
      pageSubtitle="Reserved upcoming BioScope module"
      userEmail={user?.email ?? demoSession?.email ?? ""}
      userName={profile?.full_name ?? demoSession?.fullName ?? null}
      role={profile?.role ?? demoSession?.role ?? null}
      reducedMotion={preferences?.reduced_motion ?? false}
      isDemoMode={isDemoMode}
      demoSession={demoSession}
    >
      <Card className="border-cyan-400/20">
        <CardHeader>
          <div className="mb-2 flex items-center gap-2">
            <Badge variant="amber">
              <Lock className="size-3" aria-hidden="true" />
              Upcoming Module
            </Badge>
          </div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs leading-relaxed text-slate-300">
            This module is reserved in the BioScope navigation architecture and
            is intentionally disabled until its dedicated phase is implemented.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-cyan-400 px-4 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Return to Overview
          </Link>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
