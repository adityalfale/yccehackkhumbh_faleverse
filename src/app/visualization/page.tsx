import { ArrowLeft, Box, Lock, QrCode, Smartphone } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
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
import { requireAuthenticatedContext } from "@/lib/auth/server";

async function VisualizationContent() {
  const { user, profile, preferences, isDemoMode, demoSession } =
    await requireAuthenticatedContext("/visualization");

  return (
    <DashboardShell
      pageTitle="3D Anatomy Explorer"
      pageSubtitle="Reserved integration architecture for educational anatomy & optional VR viewing"
      userEmail={user?.email ?? demoSession?.email ?? ""}
      userName={profile?.full_name ?? demoSession?.fullName ?? null}
      role={profile?.role ?? demoSession?.role ?? null}
      reducedMotion={preferences?.reduced_motion ?? false}
      isDemoMode={isDemoMode}
      demoSession={demoSession}
    >
      <Card className="border-cyan-400/20">
        <CardHeader>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <Badge variant="amber">
              <Lock className="size-3" aria-hidden="true" />
              Upcoming Module
            </Badge>
            <Badge variant="slate">Educational Anatomy Only</Badge>
          </div>
          <CardTitle className="flex items-center gap-2">
            <Box className="size-5 text-cyan-300" aria-hidden="true" />
            3D Anatomy Explorer &amp; Optional Smartphone VR Target
          </CardTitle>
          <CardDescription>
            Navigation and interface integration points prepared for the future
            educational anatomy phase. The interactive 3D/VR viewer is not yet
            implemented.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 text-xs text-slate-300">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-cyan-400/15 bg-[#081224]/70 p-4 space-y-2">
              <p className="font-semibold text-cyan-200">
                Standard &amp; Mobile Touch Viewer (Planned)
              </p>
              <ul className="list-disc space-y-1 pl-4 text-slate-300">
                <li>Interactive desktop WebGL/Canvas anatomy explorer</li>
                <li>Touch-friendly mobile gestures on the local workspace</li>
                <li>Educational non-predictive anatomical labeling only</li>
              </ul>
            </div>

            <div className="rounded-xl border border-teal-400/15 bg-[#081224]/70 p-4 space-y-2">
              <p className="flex items-center gap-1.5 font-semibold text-teal-200">
                <Smartphone className="size-3.5" aria-hidden="true" />
                Optional Irusu Smartphone VR Companion (Planned)
              </p>
              <ul className="list-disc space-y-1 pl-4 text-slate-300">
                <li>Optional View in VR launch trigger &amp; Exit VR control</li>
                <li>Standalone Vercel VR host: yccehackkhumbhfaleverse.vercel.app</li>
                <li>Landscape stereo rendering &amp; optional device orientation</li>
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" disabled>
              View in VR (Upcoming)
            </Button>
            <Button type="button" variant="outline" disabled>
              <QrCode className="size-3.5" aria-hidden="true" />
              QR Mobile Link (Upcoming)
            </Button>
            <Link
              href="/dashboard"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-cyan-400 px-4 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Return to Overview
            </Link>
          </div>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}

export default function VisualizationPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading 3D Anatomy Explorer..." />}>
      <VisualizationContent />
    </Suspense>
  );
}
