import { Suspense } from "react";
import { EvaluationDashboardView } from "@/components/evaluation/evaluation-dashboard-view";
import { PageLoading } from "@/components/layout/page-loading";
import {
  getPhase5EvidenceData,
  requireAuthenticatedContext,
} from "@/lib/auth/server";

async function EvaluationContent() {
  const context = await requireAuthenticatedContext("/evaluation");

  if (context.isDemoMode && context.demoSession) {
    return (
      <EvaluationDashboardView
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
    <EvaluationDashboardView
      userEmail={context.user.email ?? ""}
      userName={context.profile?.full_name ?? null}
      role={context.profile?.role ?? null}
      reducedMotion={context.preferences?.reduced_motion ?? false}
      initialProjects={evidence.projects}
      initialMetrics={evidence.metrics}
    />
  );
}

export default function EvaluationPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading Evaluation Dashboard..." />}>
      <EvaluationContent />
    </Suspense>
  );
}
