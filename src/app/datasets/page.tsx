import { Suspense } from "react";
import { DatasetRegistryView } from "@/components/datasets/dataset-registry-view";
import { PageLoading } from "@/components/layout/page-loading";
import {
  getPhase5EvidenceData,
  requireAuthenticatedContext,
} from "@/lib/auth/server";

async function DatasetsContent() {
  const context = await requireAuthenticatedContext("/datasets");

  if (context.isDemoMode && context.demoSession) {
    return (
      <DatasetRegistryView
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
    <DatasetRegistryView
      userEmail={context.user.email ?? ""}
      userName={context.profile?.full_name ?? null}
      role={context.profile?.role ?? null}
      reducedMotion={context.preferences?.reduced_motion ?? false}
      initialProjects={evidence.projects}
      initialDatasets={evidence.datasets}
      initialBookmarks={evidence.bookmarks}
    />
  );
}

export default function DatasetsPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading Dataset Registry..." />}>
      <DatasetsContent />
    </Suspense>
  );
}
