import { Suspense } from "react";
import { PageLoading } from "@/components/layout/page-loading";
import { UploadHistoryView } from "@/components/upload/upload-history-view";
import {
  getDashboardWorkspaceData,
  requireAuthenticatedContext,
} from "@/lib/auth/server";

async function UploadHistoryContent() {
  const context = await requireAuthenticatedContext("/uploads/history");

  if (context.isDemoMode && context.demoSession) {
    return (
      <UploadHistoryView
        userEmail={context.demoSession.email}
        role={context.demoSession.role}
        demoSession={context.demoSession}
      />
    );
  }

  if (!context.user) {
    return null;
  }

  const workspace = await getDashboardWorkspaceData(context.profile);

  return (
    <UploadHistoryView
      userEmail={context.user.email ?? ""}
      userName={context.profile?.full_name ?? null}
      role={context.profile?.role ?? null}
      reducedMotion={context.preferences?.reduced_motion ?? false}
      initialDocuments={workspace.uploadedDocuments}
    />
  );
}

export default function UploadHistoryPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading Upload History..." />}>
      <UploadHistoryContent />
    </Suspense>
  );
}
