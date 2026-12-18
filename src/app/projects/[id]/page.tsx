import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PageLoading } from "@/components/layout/page-loading";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DemoProjectDetailView } from "@/components/workspace/demo-project-detail-view";
import { ProjectDetailTabs } from "@/components/workspace/project-detail-tabs";
import {
  getProjectDetailsData,
  requireAuthenticatedContext,
} from "@/lib/auth/server";
import { RESEARCH_DOMAIN_LABELS } from "@/lib/workspace/validation";

async function ProjectDetailsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, context] = await Promise.all([
    params,
    requireAuthenticatedContext("/workspace"),
  ]);

  if (context.isDemoMode && context.demoSession) {
    return (
      <DemoProjectDetailView
        demoSession={context.demoSession}
        projectId={id}
      />
    );
  }
  if (!context.user) {
    return null;
  }

  const role = context.profile?.role ?? null;
  const details = await getProjectDetailsData(id, context.profile);

  if (!details.project) {
    return (
      <DashboardShell
        pageTitle="Project Not Found"
        pageSubtitle="The project could not be located or you do not have access"
        userEmail={context.user.email ?? ""}
        userName={context.profile?.full_name ?? null}
        role={role}
        reducedMotion={context.preferences?.reduced_motion ?? false}
      >
        <Card className="border-cyan-400/20">
          <CardHeader>
            <CardTitle>Project unavailable</CardTitle>
            <CardDescription>
              {details.queryError ||
                "This project does not exist or is restricted by Row Level Security."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/workspace"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-cyan-400 px-4 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Back to Research Workspace
            </Link>
          </CardContent>
        </Card>
      </DashboardShell>
    );
  }

  const project = details.project;
  const canEdit =
    project.owner_id === context.user.id || role === "administrator";

  return (
    <DashboardShell
      pageTitle={project.title}
      pageSubtitle={RESEARCH_DOMAIN_LABELS[project.research_domain]}
      userEmail={context.user.email ?? ""}
      userName={context.profile?.full_name ?? null}
      role={role}
      reducedMotion={context.preferences?.reduced_motion ?? false}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/workspace"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:underline"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to Research Workspace
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="cyan">
            {RESEARCH_DOMAIN_LABELS[project.research_domain]}
          </Badge>
          <Badge
            variant={
              project.status === "active"
                ? "teal"
                : project.status === "archived"
                  ? "slate"
                  : "amber"
            }
          >
            {project.status}
          </Badge>
        </div>
      </div>

      <ProjectDetailTabs
        project={project}
        members={details.members}
        publications={details.publications}
        notes={details.notes}
        surveillance={details.surveillance}
        reports={details.reports}
        canEdit={canEdit}
      />
    </DashboardShell>
  );
}

export default function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<PageLoading label="Loading project workspace..." />}>
      <ProjectDetailsContent params={params} />
    </Suspense>
  );
}
