import { Suspense } from "react";
import { PageLoading } from "@/components/layout/page-loading";
import { SurveillanceDashboardView } from "@/components/surveillance/surveillance-dashboard-view";
import {
  getPhase5EvidenceData,
  requireAuthenticatedContext,
} from "@/lib/auth/server";

async function SurveillanceContent() {
  const context = await requireAuthenticatedContext("/surveillance");

  if (context.isDemoMode && context.demoSession) {
    return (
      <SurveillanceDashboardView
        userEmail={context.demoSession.email}
        role={context.demoSession.role}
        demoSession={context.demoSession}
      />
    );
  }

  if (!context.user) {
    return null;
  }

  const evidence = await getPhase5EvidenceData(context.profile);

  return (
    <SurveillanceDashboardView
      userEmail={context.user.email ?? ""}
      userName={context.profile?.full_name ?? null}
      role={context.profile?.role ?? null}
      reducedMotion={context.preferences?.reduced_motion ?? false}
      initialRecords={evidence.surveillance}
      initialPublications={evidence.publications}
    />
  );
}

export default function SurveillancePage() {
  return (
    <Suspense
      fallback={<PageLoading label="Loading Historical Surveillance..." />}
    >
      <SurveillanceContent />
    </Suspense>
  );
}
