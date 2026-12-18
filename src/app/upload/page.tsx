import { Suspense } from "react";
import { PageLoading } from "@/components/layout/page-loading";
import { MultiUploadWorkspace } from "@/components/upload/multi-upload-workspace";
import {
  getPhase5EvidenceData,
  requireAuthenticatedContext,
} from "@/lib/auth/server";

async function UploadPageContent() {
  const context = await requireAuthenticatedContext("/upload");

  if (context.isDemoMode && context.demoSession) {
    return (
      <MultiUploadWorkspace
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
    <MultiUploadWorkspace
      userEmail={context.user.email ?? ""}
      userName={context.profile?.full_name ?? null}
      role={context.profile?.role ?? null}
      reducedMotion={context.preferences?.reduced_motion ?? false}
      initialProjects={evidence.projects}
    />
  );
}

export default function UploadPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading Upload Research Data..." />}>
      <UploadPageContent />
    </Suspense>
  );
}
