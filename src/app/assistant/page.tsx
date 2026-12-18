import { ArrowLeft, Bot, Lock, ShieldCheck } from "lucide-react";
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
import { requireAuthenticatedContext } from "@/lib/auth/server";
import { BIOSCOPE_MCP_TOOLS } from "@/services/mcp-tools";

async function AssistantContent() {
  const { user, profile, preferences, isDemoMode, demoSession } =
    await requireAuthenticatedContext("/assistant");

  return (
    <DashboardShell
      pageTitle="AI Research Assistant"
      pageSubtitle="Reserved read-only MCP tool interfaces (upcoming module)"
      userEmail={user?.email ?? demoSession?.email ?? ""}
      userName={profile?.full_name ?? demoSession?.fullName ?? null}
      role={profile?.role ?? demoSession?.role ?? null}
      reducedMotion={preferences?.reduced_motion ?? false}
      isDemoMode={isDemoMode}
      demoSession={demoSession}
    >
      <Card className="border-cyan-400/20">
        <CardHeader>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <Badge variant="amber">
              <Lock className="size-3" aria-hidden="true" />
              Upcoming Module
            </Badge>
            <Badge variant="teal">
              <ShieldCheck className="size-3" aria-hidden="true" />
              Read-Only MCP Contracts Prepared
            </Badge>
          </div>
          <CardTitle className="flex items-center gap-2">
            <Bot className="size-5 text-cyan-300" aria-hidden="true" />
            AI Research Assistant (MCP Interface Preview)
          </CardTitle>
          <CardDescription>
            Modular read-only MCP service interfaces are defined in
            src/services/mcp-tools.ts with RBAC checks. Live AI chat is disabled
            until the assistant phase is implemented.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            {BIOSCOPE_MCP_TOOLS.map((tool) => (
              <div
                key={tool.name}
                className="rounded-xl border border-cyan-400/15 bg-[#081224]/75 p-3.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono font-semibold text-cyan-200">
                    {tool.name}
                  </code>
                  <Badge variant="slate" className="text-[10px]">
                    {tool.requiredPermission}
                  </Badge>
                </div>
                <p className="mt-1.5 text-slate-300">{tool.description}</p>
              </div>
            ))}
          </div>

          <Link
            href="/dashboard"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-cyan-400 px-4 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Return to Overview
          </Link>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}

export default function AssistantPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading AI Research Assistant..." />}>
      <AssistantContent />
    </Suspense>
  );
}
