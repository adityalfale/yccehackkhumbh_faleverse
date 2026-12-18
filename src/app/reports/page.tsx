import { Suspense } from "react";
import { PageLoading } from "@/components/layout/page-loading";
import { ReportCentreView } from "@/components/workspace/report-centre-view";
import {
  getPhase5EvidenceData,
  requireAuthenticatedContext,
} from "@/lib/auth/server";

async function ReportsContent() {
  const context = await requireAuthenticatedContext("/reports");

  if (context.isDemoMode && context.demoSession) {
    return (
      <ReportCentreView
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
    <ReportCentreView
      userEmail={context.user.email ?? ""}
      userName={context.profile?.full_name ?? null}
      role={context.profile?.role ?? null}
      reducedMotion={context.preferences?.reduced_motion ?? false}
      initialProjects={evidence.projects}
      initialReports={evidence.reports}
      initialPublications={evidence.publications}
      initialDatasets={evidence.datasets}
      initialSurveillance={evidence.surveillance}
      initialMetrics={evidence.metrics}
    />
  );
}

export default function ReportsPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading Report Centre..." />}>
      <ReportsContent />
    </Suspense>
  );
}
