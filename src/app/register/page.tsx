import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/register-form";
import { AuthCardShell } from "@/components/layout/auth-card-shell";
import { BioScopeHeader } from "@/components/layout/bioscope-header";
import { PageLoading } from "@/components/layout/page-loading";
import { getAuthenticatedContext } from "@/lib/auth/server";

async function RegisterContent() {
  const context = await getAuthenticatedContext();

  if (context.user) {
    redirect("/dashboard");
  }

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
