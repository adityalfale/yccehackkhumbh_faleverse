import Link from "next/link";
import { Microscope, ShieldCheck, UserCheck } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ROLE_LABELS, type UserRole } from "@/types/auth";

interface BioScopeHeaderProps {
  authenticated?: boolean;
  userEmail?: string | null;
  role?: UserRole | null;
  isDemoMode?: boolean;
}

export function BioScopeHeader({
  authenticated = false,
  userEmail = null,
  role = null,
  isDemoMode = false,
}: BioScopeHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-cyan-400/15 bg-[#060d1b]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href={authenticated ? "/dashboard" : "/"}
          className="flex items-center gap-2.5 text-slate-100 transition-opacity hover:opacity-90"
        >
          <span className="flex size-9 items-center justify-center rounded-xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/20 to-teal-500/20 text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.18)]">
            <Microscope className="size-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="text-sm font-semibold tracking-tight text-slate-100 sm:text-base">
              BioScope
            </span>
            <span className="hidden font-mono text-[10px] tracking-widest text-cyan-300/80 uppercase sm:block">
              Research Workspace
            </span>
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-2 sm:gap-3"
        >
          {authenticated ? (
            <>
              {isDemoMode ? (
                <Badge variant="amber" className="text-[10px]">
                  Demo Mode
                </Badge>
              ) : null}
              {role ? (
                <Badge variant="teal" className="hidden md:inline-flex">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  {ROLE_LABELS[role]}
                </Badge>
              ) : null}
              {userEmail ? (
                <span className="hidden max-w-[180px] truncate font-mono text-xs text-slate-300 lg:inline">
                  {userEmail}
                </span>
              ) : null}
              <Link
                href="/dashboard"
                className="inline-flex h-8 items-center rounded-lg px-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-cyan-400/10 hover:text-cyan-200 sm:text-sm"
              >
                Dashboard
              </Link>
              <Link
                href="/profile"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-cyan-400/10 hover:text-cyan-200 sm:text-sm"
              >
                <UserCheck className="size-3.5 text-cyan-300" aria-hidden="true" />
                Profile
              </Link>
              <form action={signOutAction}>
                <Button type="submit" variant="outline" size="sm">
                  Sign out
                </Button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-8 items-center rounded-lg border border-cyan-400/25 px-3 text-xs font-medium text-slate-100 transition-colors hover:bg-cyan-400/10 sm:text-sm"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="inline-flex h-8 items-center rounded-lg bg-cyan-400 px-3 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300 sm:text-sm"
              >
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
