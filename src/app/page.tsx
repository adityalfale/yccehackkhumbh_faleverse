import {
  ArrowRight,
  BarChart3,
  Box,
  DatabaseZap,
  FileSpreadsheet,
  Layers,
  LockKeyhole,
  Microscope,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import {
  AnatomySchematicIllustration,
  WorkspaceTopologyIllustration,
} from "@/components/landing/scientific-illustrations";
import { BioScopeHeader } from "@/components/layout/bioscope-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuthenticatedContext } from "@/lib/auth/server";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, USER_ROLES } from "@/types/auth";

async function DynamicHeader() {
  const { user, profile, isDemoMode, demoSession } =
    await getAuthenticatedContext();
  return (
    <BioScopeHeader
      authenticated={Boolean(user || (isDemoMode && demoSession))}
      userEmail={user?.email ?? demoSession?.email ?? null}
      role={profile?.role ?? demoSession?.role ?? null}
      isDemoMode={isDemoMode}
    />
  );
}

async function HeroButtons() {
  const { user, isDemoMode, demoSession } = await getAuthenticatedContext();

  if (user || (isDemoMode && demoSession)) {
    return (
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          href="/dashboard"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-6 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300"
        >
          Open Dashboard
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
        <Link
          href="/workspace"
          className="inline-flex h-11 items-center justify-center rounded-xl border border-cyan-400/30 bg-[#0b172c] px-6 text-sm font-medium text-slate-100 transition-colors hover:bg-cyan-400/10"
        >
          Research Workspace
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Link
        href="/register"
        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-6 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300"
      >
        Get Started
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
      <Link
        href="/login"
        className="inline-flex h-11 items-center justify-center rounded-xl border border-cyan-400/30 bg-[#0b172c] px-6 text-sm font-medium text-slate-100 transition-colors hover:bg-cyan-400/10"
      >
        Sign In
      </Link>
    </div>
  );
}

const CAPABILITIES = [
  {
    title: "Nipah Evidence & Knowledge Hub",
    description:
      "Curate authoritative WHO, CDC, NCDC, and ICMR Nipah publications with searchable summaries, bookmarks, and project linking.",
    icon: Layers,
  },
  {
    title: "Historical Aggregate Surveillance",
    description:
      "Import, validate, and chart non-sensitive published aggregate surveillance counts without storing patient or sequence records.",
    icon: FileSpreadsheet,
  },
  {
    title: "Transparent Evaluation & Reports",
    description:
      "Compare verified published aggregate evaluation metrics and generate structured Nipah research reports for authorised teams.",
    icon: DatabaseZap,
  },
  {
    title: "Educational Anatomy Explorer",
    description:
      "Architecture prepared for interactive educational human anatomy modules and optional stereo viewing in upcoming phases.",
    icon: Box,
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden">
      <Suspense fallback={<BioScopeHeader />}>
        <DynamicHeader />
      </Suspense>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {/* Hero Section */}
        <section className="grid items-center gap-8 rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-[#0c1a33]/95 via-[#091529]/95 to-[#071222]/95 p-6 shadow-[0_24px_64px_rgba(2,10,24,0.75)] sm:p-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="cyan">
                <Microscope className="size-3.5" aria-hidden="true" />
                Nipah Research Intelligence
              </Badge>
              <Badge variant="teal">
                <LockKeyhole className="size-3.5" aria-hidden="true" />
                Non-Sensitive Aggregate Scope
              </Badge>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
              Nipah virus public health research &amp;{" "}
              <span className="bg-gradient-to-r from-cyan-300 to-teal-300 bg-clip-text text-transparent">
                published evidence workspace.
              </span>
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              BioScope helps authorised researchers organise published Nipah
              virus literature, validate historical aggregate surveillance
              tables, review evaluation metrics, and compile structured research
              reports without storing patient-identifiable or sequence data.
            </p>

            <Suspense
              fallback={
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Link
                    href="/register"
                    className="inline-flex h-11 items-center justify-center rounded-xl bg-cyan-400 px-6 text-sm font-semibold text-slate-950"
                  >
                    Get Started
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex h-11 items-center justify-center rounded-xl border border-cyan-400/30 bg-[#0b172c] px-6 text-sm font-medium text-slate-100"
                  >
                    Sign In
                  </Link>
                </div>
              }
            >
              <HeroButtons />
            </Suspense>
          </div>

          <div className="lg:col-span-5">
            <AnatomySchematicIllustration />
          </div>
        </section>

        {/* Research Workspace & Interactive Anatomy Overview */}
        <section
          aria-labelledby="workspace-overview-heading"
          className="grid items-center gap-8 lg:grid-cols-12"
        >
          <div className="order-2 lg:order-1 lg:col-span-5">
            <WorkspaceTopologyIllustration />
          </div>

          <div className="order-1 space-y-4 lg:order-2 lg:col-span-7">
            <Badge variant="teal">Workspace &amp; Anatomy Architecture</Badge>
            <h2
              id="workspace-overview-heading"
              className="text-2xl font-semibold tracking-tight text-slate-100"
            >
              Structured from project creation to educational visualization
            </h2>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              Researchers organize multi-phase studies in the Research Workspace
              while Public Health Analysts review explicitly authorized
              aggregate summaries. Interactive 3D anatomy inspection and
              evaluation workflows are reserved in the navigation shell as
              upcoming modules so teams only interact with verified capabilities.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-cyan-400/15 bg-[#0a162b]/80 p-4">
                <p className="text-xs font-semibold tracking-wide text-cyan-300 uppercase">
                  Research Workspace
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Filterable project registry, live status transitions, archive
                  controls, and member visibility enforced by database policies.
                </p>
              </div>
              <div className="rounded-xl border border-teal-400/15 bg-[#0a162b]/80 p-4">
                <p className="text-xs font-semibold tracking-wide text-teal-300 uppercase">
                  Interactive Anatomy
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Layered educational reference schemas designed for browser and
                  optional mobile stereo inspection without clinical diagnostic
                  claims.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Platform Capabilities */}
        <section aria-labelledby="capabilities-heading" className="space-y-5">
          <div>
            <h2
              id="capabilities-heading"
              className="text-2xl font-semibold tracking-tight text-slate-100"
            >
              Platform Capabilities
            </h2>
            <p className="text-sm text-slate-400">
              Engineered for reproducible hackathon and institutional workflows.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <Card key={cap.title} className="border-cyan-400/15 bg-[#0a162b]/90">
                  <CardHeader className="pb-2">
                    <div className="mb-2 flex size-9 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-300">
                      <Icon className="size-4" aria-hidden="true" />
                    </div>
                    <CardTitle className="text-sm font-semibold">
                      {cap.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs leading-relaxed text-slate-300">
                      {cap.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Role-Based Access Architecture */}
        <section aria-labelledby="rbac-roles-heading" className="space-y-5">
          <div>
            <h2
              id="rbac-roles-heading"
              className="text-2xl font-semibold tracking-tight text-slate-100"
            >
              Role-Based Access Control
            </h2>
            <p className="text-sm text-slate-400">
              Least-privilege permissions verified across server actions and
              Supabase Row Level Security.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {USER_ROLES.map((role) => {
              const Icon =
                role === "administrator"
                  ? ShieldCheck
                  : role === "public_health_analyst"
                    ? BarChart3
                    : Microscope;

              return (
                <Card key={role} className="border-cyan-400/15 bg-[#0a162b]/90">
                  <CardHeader className="pb-2">
                    <div className="mb-2 flex size-10 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-300">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <CardTitle className="text-base">
                      {ROLE_LABELS[role]}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-slate-300">
                      {ROLE_DESCRIPTIONS[role]}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-cyan-400/15 bg-[#050b17] py-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-4 px-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="space-y-1">
            <p className="font-semibold text-slate-200">
              BioScope — Nipah Research Intelligence Platform
            </p>
            <p>
              Published evidence, aggregate surveillance, and educational anatomy
              only. Does not accept patient records or sequence data.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono">
            <Link href="/login" className="hover:text-cyan-300">
              Sign In
            </Link>
            <Link href="/register" className="hover:text-cyan-300">
              Get Started
            </Link>
            <Link href="/api/health" className="hover:text-cyan-300">
              /api/health
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
