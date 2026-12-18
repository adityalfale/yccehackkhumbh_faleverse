import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PageLoading } from "@/components/layout/page-loading";
import { AnatomyExplorerView } from "@/components/visualization/anatomy-explorer-view";
import { requireAuthenticatedContext } from "@/lib/auth/server";
import { resolveConfiguredVrUrl } from "@/lib/env";

async function VisualizationContent() {
  const { user, profile, preferences, isDemoMode, demoSession } =
    await requireAuthenticatedContext("/visualization");
  const configuredVrUrl = resolveConfiguredVrUrl();

  return (
    <DashboardShell
      pageTitle="3D Anatomy Explorer"
      pageSubtitle="Interactive educational human anatomy workspace (NIH HuBMAP CCF 3D Reference)"
      userEmail={user?.email ?? demoSession?.email ?? ""}
      userName={profile?.full_name ?? demoSession?.fullName ?? null}
      role={profile?.role ?? demoSession?.role ?? null}
      reducedMotion={preferences?.reduced_motion ?? false}
      isDemoMode={isDemoMode}
      demoSession={demoSession}
    >
      <AnatomyExplorerView
        reducedMotion={preferences?.reduced_motion ?? false}
        configuredVrUrl={configuredVrUrl}
      />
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
