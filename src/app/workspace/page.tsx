import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PageLoading } from "@/components/layout/page-loading";
import { DemoWorkspaceView } from "@/components/workspace/demo-workspace-view";
import { WorkspaceBrowser } from "@/components/workspace/workspace-browser";
import { hasPermission } from "@/lib/auth/rbac";
import {
  getDashboardWorkspaceData,
  requireAuthenticatedContext,
} from "@/lib/auth/server";

async function WorkspaceContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, context] = await Promise.all([
    searchParams,
    requireAuthenticatedContext("/workspace"),
  ]);

  const initialQuery = typeof params.q === "string" ? params.q : "";
  const initialShowCreate = params.new === "1";

  if (context.isDemoMode && context.demoSession) {
    return (
      <DemoWorkspaceView
        demoSession={context.demoSession}
        initialQuery={initialQuery}
        initialShowCreate={initialShowCreate}
      />
    );
  }
  if (!context.user) {
    return null;
  }

  const workspace = await getDashboardWorkspaceData(context.profile);
  const role = context.profile?.role ?? null;
  const canCreateProject = hasPermission(role, "projects:create");

  return (
    <DashboardShell
      pageTitle="Research Workspace"
      pageSubtitle="Create, filter, edit, and archive authorized research projects"
      userEmail={context.user.email ?? ""}
      userName={context.profile?.full_name ?? null}
      role={role}
      reducedMotion={context.preferences?.reduced_motion ?? false}
      initialSearch={initialQuery}
    >
      <WorkspaceBrowser
        projects={workspace.projects}
        reports={workspace.reports}
        currentUserId={context.user.id}
        role={role}
        canCreateProject={canCreateProject}
        initialQuery={initialQuery}
        initialShowCreate={initialShowCreate}
      />
    </DashboardShell>
  );
}

export default function WorkspacePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<PageLoading label="Loading research workspace..." />}>
      <WorkspaceContent searchParams={searchParams} />
    </Suspense>
  );
}
