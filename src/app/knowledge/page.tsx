import { Suspense } from "react";
import { KnowledgeHubView } from "@/components/knowledge/knowledge-hub-view";
import { PageLoading } from "@/components/layout/page-loading";
import {
  getPhase5EvidenceData,
  requireAuthenticatedContext,
} from "@/lib/auth/server";

async function KnowledgeContent() {
  const context = await requireAuthenticatedContext("/knowledge");

  if (context.isDemoMode && context.demoSession) {
    return (
      <KnowledgeHubView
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
    <KnowledgeHubView
      userEmail={context.user.email ?? ""}
      userName={context.profile?.full_name ?? null}
      role={context.profile?.role ?? null}
      reducedMotion={context.preferences?.reduced_motion ?? false}
      initialProjects={evidence.projects}
      initialSavedPublications={evidence.publications}
      initialBookmarks={evidence.bookmarks}
    />
  );
}

export default function KnowledgePage() {
  return (
    <Suspense fallback={<PageLoading label="Loading Nipah Knowledge Hub..." />}>
      <KnowledgeContent />
    </Suspense>
  );
}
