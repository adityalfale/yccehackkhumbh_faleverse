import Link from "next/link";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { AuthCardShell } from "@/components/layout/auth-card-shell";
import { BioScopeHeader } from "@/components/layout/bioscope-header";
import { PageLoading } from "@/components/layout/page-loading";
import { getAuthenticatedContext } from "@/lib/auth/server";

async function ResetPasswordContent() {
  const context = await getAuthenticatedContext();

  return (
    <AuthCardShell
      title="Set a new password"
      description="Choose a strong password for your BioScope research account."
      supabaseConfigured={context.configured}
      footer={
        <span>
          Return to{" "}
          <Link href="/login" className="font-medium text-cyan-300 hover:underline">
            sign in
          </Link>
        </span>
      }
    >
      <ResetPasswordForm
        supabaseConfigured={context.configured}
        hasRecoverySession={Boolean(context.user)}
      />
    </AuthCardShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <BioScopeHeader />
      <main className="flex-1">
        <Suspense fallback={<PageLoading label="Checking recovery session..." />}>
          <ResetPasswordContent />
        </Suspense>
      </main>
    </div>
  );
}
