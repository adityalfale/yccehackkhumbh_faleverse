import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DemoLoginPanel } from "@/components/auth/demo-login-panel";
import { RegisterForm } from "@/components/auth/register-form";
import { AuthCardShell } from "@/components/layout/auth-card-shell";
import { BioScopeHeader } from "@/components/layout/bioscope-header";
import { PageLoading } from "@/components/layout/page-loading";
import { getAuthenticatedContext } from "@/lib/auth/server";
import { isDemoModeEnabled } from "@/lib/env";

async function RegisterContent() {
  const context = await getAuthenticatedContext();

  if (context.user || (context.isDemoMode && context.demoSession)) {
    redirect("/dashboard");
  }

  const demoModeEnabled = isDemoModeEnabled();

  return (
    <AuthCardShell
      title="Create BioScope account"
      description="Register as a Researcher or Public Health Analyst with email verification."
      supabaseConfigured={context.configured}
      footer={
        <span>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-cyan-300 hover:underline">
            Sign in
          </Link>
        </span>
      }
    >
      <RegisterForm supabaseConfigured={context.configured} />
      <DemoLoginPanel demoModeEnabled={demoModeEnabled} />
    </AuthCardShell>
  );
}

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <BioScopeHeader />
      <main className="flex-1">
        <Suspense fallback={<PageLoading label="Loading registration..." />}>
          <RegisterContent />
        </Suspense>
      </main>
    </div>
  );
}
