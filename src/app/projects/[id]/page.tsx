import { ArrowLeft, FileText, Users } from "lucide-react";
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
import { ProjectEditForm } from "@/components/workspace/project-edit-form";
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
      pageSubtitle={`Slug: ${project.slug}`}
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

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="border-cyan-400/20 lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base">
              {canEdit ? "Edit Project Settings" : "Project Overview"}
            </CardTitle>
            <CardDescription>
              {canEdit
                ? "Update title, domain, status, description, or archive state."
                : "Read-only project view. Only the owner or an Administrator can edit this project."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {canEdit ? (
              <ProjectEditForm project={project} />
            ) : (
              <div className="space-y-3 text-sm text-slate-300">
                <p>{project.description || "No description provided."}</p>
                <p className="font-mono text-xs text-slate-400">
                  Last updated: {new Date(project.updated_at).toISOString()}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <Card className="border-cyan-400/15">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="size-4 text-cyan-300" aria-hidden="true" />
                Project Members ({details.members.length})
              </CardTitle>
              <CardDescription>
                Collaborators explicitly assigned via project_members.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {details.members.length === 0 ? (
                <p className="rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-4 text-xs text-slate-400">
                  No additional collaborators assigned yet. Project owner retains
                  full access.
                </p>
              ) : (
                <ul className="space-y-2">
                  {details.members.map((member) => (
                    <li
                      key={member.id}
                      className="flex items-center justify-between rounded-xl border border-cyan-400/10 bg-[#081224]/70 px-3 py-2 text-xs"
                    >
                      <span className="truncate font-mono text-slate-300">
                        {member.user_id}
                      </span>
                      <Badge variant="slate">{member.member_role}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="border-cyan-400/15">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="size-4 text-teal-300" aria-hidden="true" />
                Project Reports ({details.reports.length})
              </CardTitle>
              <CardDescription>
                Authorised aggregate reports linked to this project.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {details.reports.length === 0 ? (
                <p className="rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-4 text-xs text-slate-400">
                  No aggregate reports attached to this project yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {details.reports.map((report) => (
                    <li
                      key={report.id}
                      className="rounded-xl border border-cyan-400/10 bg-[#081224]/70 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-100">
                          {report.title}
                        </span>
                        <Badge variant="teal">{report.visibility}</Badge>
                      </div>
                      {report.summary ? (
                        <p className="mt-1 text-slate-400">{report.summary}</p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}

export default function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<PageLoading label="Loading project details..." />}>
      <ProjectDetailsContent params={params} />
    </Suspense>
  );
}
