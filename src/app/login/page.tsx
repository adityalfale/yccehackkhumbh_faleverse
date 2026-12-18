import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DemoLoginPanel } from "@/components/auth/demo-login-panel";
import { LoginForm } from "@/components/auth/login-form";
import { AuthCardShell } from "@/components/layout/auth-card-shell";
import { BioScopeHeader } from "@/components/layout/bioscope-header";
import { PageLoading } from "@/components/layout/page-loading";
import { getAuthenticatedContext } from "@/lib/auth/server";
import { sanitizeRedirectPath } from "@/lib/auth/validation";
import { isDemoModeEnabled } from "@/lib/env";

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, context] = await Promise.all([
    searchParams,
    getAuthenticatedContext(),
  ]);

  if (context.user || (context.isDemoMode && context.demoSession)) {
    redirect("/dashboard");
  }

  const demoModeEnabled = isDemoModeEnabled();

  const rawRedirect =
    typeof params.redirectTo === "string" ? params.redirectTo : undefined;
  const redirectTo = sanitizeRedirectPath(rawRedirect, "/dashboard");
  const errorParam = typeof params.error === "string" ? params.error : null;
  const reasonParam = typeof params.reason === "string" ? params.reason : null;
  const loggedOut = params.loggedOut === "1";

  let noticeMessage: string | null = null;
  let noticeKind: "info" | "error" = "info";

  if (errorParam === "auth_callback_failed") {
    noticeMessage =
      "Email verification or sign-in link could not be validated. Please sign in or request a new link.";
    noticeKind = "error";
  } else if (errorParam === "supabase_unconfigured" || reasonParam === "unconfigured") {
    noticeMessage =
      "Authentication requires valid Supabase environment variables before protected routes can be accessed.";
    noticeKind = "error";
  } else if (loggedOut) {
    noticeMessage = "You have been signed out of BioScope.";
    noticeKind = "info";
  } else if (rawRedirect) {
    noticeMessage = "Sign in to access your protected BioScope workspace.";
    noticeKind = "info";
  }

  return (
    <AuthCardShell
      title="Sign in to BioScope"
      description="Access your verified research workspace and role-authorized reports."
      supabaseConfigured={context.configured}
      footer={
        <span>
          Need a BioScope account?{" "}
          <Link href="/register" className="font-medium text-cyan-300 hover:underline">
            Register here
          </Link>
        </span>
      }
    >
      <LoginForm
        supabaseConfigured={context.configured}
        redirectTo={redirectTo}
        noticeMessage={noticeMessage}
        noticeKind={noticeKind}
      />
      <DemoLoginPanel
        demoModeEnabled={demoModeEnabled}
        redirectTo={redirectTo}
      />
    </AuthCardShell>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <BioScopeHeader />
      <main className="flex-1">
        <Suspense fallback={<PageLoading label="Preparing sign-in..." />}>
          <LoginContent searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
