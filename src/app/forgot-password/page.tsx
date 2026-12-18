import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { AuthCardShell } from "@/components/layout/auth-card-shell";
import { BioScopeHeader } from "@/components/layout/bioscope-header";
import { PageLoading } from "@/components/layout/page-loading";
import { getAuthenticatedContext } from "@/lib/auth/server";

async function ForgotPasswordContent() {
  const context = await getAuthenticatedContext();

  if (context.user) {
    redirect("/dashboard");
  }

  return (
    <AuthCardShell
      title="Reset your password"
      description="Enter your account email and we will send a secure verification link."
      supabaseConfigured={context.configured}
      footer={
        <span>
          Remembered your credentials?{" "}
          <Link href="/login" className="font-medium text-cyan-300 hover:underline">
            Back to sign in
          </Link>
        </span>
      }
    >
      <ForgotPasswordForm supabaseConfigured={context.configured} />
    </AuthCardShell>
  );
}

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <BioScopeHeader />
      <main className="flex-1">
        <Suspense fallback={<PageLoading label="Loading recovery form..." />}>
          <ForgotPasswordContent />
        </Suspense>
      </main>
    </div>
  );
}
