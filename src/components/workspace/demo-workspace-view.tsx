"use client";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { WorkspaceBrowser } from "@/components/workspace/workspace-browser";
import { useDemoWorkspace } from "@/hooks/use-demo-workspace";
import { hasPermission } from "@/lib/auth/rbac";
import type { DemoSession } from "@/lib/demo/session";

export function DemoWorkspaceView({
  demoSession,
  initialQuery = "",
  initialShowCreate = false,
}: {
  demoSession: DemoSession;
  initialQuery?: string;
  initialShowCreate?: boolean;
}) {
  const { workspace } = useDemoWorkspace(demoSession);
  const displayName = workspace?.fullName || demoSession.fullName;
  const canCreateProject = hasPermission(demoSession.role, "projects:create");

  return (
    <DashboardShell
      pageTitle="Research Workspace"
      pageSubtitle="Demo Mode • Projects stored locally in browser storage"
      userEmail={demoSession.email}
      userName={displayName}
      role={demoSession.role}
      reducedMotion={workspace?.preferences.reduced_motion ?? false}
      initialSearch={initialQuery}
      isDemoMode
      demoSession={demoSession}
    >
      <WorkspaceBrowser
        projects={workspace?.projects ?? []}
        reports={[]}
        currentUserId={demoSession.sessionId}
        role={demoSession.role}
        canCreateProject={canCreateProject}
        initialQuery={initialQuery}
        initialShowCreate={initialShowCreate}
        demoSession={demoSession}
      />
    </DashboardShell>
  );
}
