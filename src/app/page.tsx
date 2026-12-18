import { ArrowRight, BarChart3, LockKeyhole, Microscope, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { BioScopeHeader } from "@/components/layout/bioscope-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuthenticatedContext } from "@/lib/auth/server";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, USER_ROLES } from "@/types/auth";

async function DynamicHeader() {
  const { user, profile } = await getAuthenticatedContext();
  return (
    <BioScopeHeader
      authenticated={Boolean(user)}
      userEmail={user?.email ?? null}
      role={profile?.role ?? null}
    />
  );
}

async function HeroActions() {
  const { user } = await getAuthenticatedContext();

  if (user) {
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
          href="/profile"
          className="inline-flex h-11 items-center justify-center rounded-xl border border-cyan-400/30 bg-[#0b172c] px-6 text-sm font-medium text-slate-100 transition-colors hover:bg-cyan-400/10"
        >
          Manage Profile
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Link
        href="/login"
        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-6 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300"
      >
        Sign in
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
      <Link
        href="/register"
        className="inline-flex h-11 items-center justify-center rounded-xl border border-cyan-400/30 bg-[#0b172c] px-6 text-sm font-medium text-slate-100 transition-colors hover:bg-cyan-400/10"
      >
        Create researcher account
      </Link>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={<BioScopeHeader />}>
        <DynamicHeader />
      </Suspense>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <section className="relative overflow-hidden rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-[#0c1a33]/95 via-[#091529]/95 to-[#071222]/95 p-6 shadow-[0_25px_70px_rgba(2,10,24,0.75)] sm:p-10 lg:p-12">
          <div className="max-w-3xl space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="cyan">
                <Microscope className="size-3.5" aria-hidden="true" />
                BioScope Research Workspace
              </Badge>
              <Badge variant="teal">
                <LockKeyhole className="size-3.5" aria-hidden="true" />
                Row-Level Security Enabled
              </Badge>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl lg:text-5xl">
              Aggregate research reporting &amp; educational anatomy,{" "}
              <span className="bg-gradient-to-r from-cyan-300 to-teal-300 bg-clip-text text-transparent">
                governed by role.
              </span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              BioScope provides persistent research accounts, user-owned
              aggregate reports, and database-enforced access control for
              researchers, public health analysts, and administrators—without
              storing individual patient records.
            </p>

            <Suspense
              fallback={
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Link
                    href="/login"
                    className="inline-flex h-11 items-center justify-center rounded-xl bg-cyan-400 px-6 text-sm font-semibold text-slate-950"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    className="inline-flex h-11 items-center justify-center rounded-xl border border-cyan-400/30 bg-[#0b172c] px-6 text-sm font-medium text-slate-100"
                  >
                    Create researcher account
                  </Link>
                </div>
              }
            >
              <HeroActions />
            </Suspense>
          </div>
        </section>

        <section aria-labelledby="rbac-roles-heading" className="space-y-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="rbac-roles-heading"
                className="text-xl font-semibold tracking-tight text-slate-100"
              >
                Role-Based Access Architecture
              </h2>
              <p className="text-sm text-slate-400">
                Permissions are enforced across Next.js server boundaries and
                PostgreSQL Row Level Security policies.
              </p>
            </div>
            <Link
              href="/api/health"
              className="font-mono text-xs text-cyan-300/90 hover:underline"
            >
              System status: /api/health
            </Link>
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
    </div>
  );
}
