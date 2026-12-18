"use client";

import { MotionConfig, motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  BookOpen,
  Bot,
  Box,
  ChevronDown,
  Database,
  FileText,
  FolderClock,
  FolderKanban,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Microscope,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  Search,
  Settings,
  UploadCloud,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { signOutAction } from "@/app/actions/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  useBioScopeRealtime,
  type RealtimeConnectionStatus,
} from "@/hooks/use-bioscope-realtime";
import type { DemoSession } from "@/lib/demo/session";
import {
  DEMO_WORKSPACE_EVENT,
  readDemoWorkspace,
} from "@/lib/demo/storage";
import { cn } from "@/lib/utils";
import { ROLE_LABELS, type UserRole } from "@/types/auth";

export type DashboardNavGroup =
  | "MAIN"
  | "VISUALISATION"
  | "INTELLIGENCE"
  | "ACCOUNT";

export interface DashboardNavItem {
  label: string;
  href: string;
  group: DashboardNavGroup;
  iconKey:
    | "overview"
    | "workspace"
    | "upload"
    | "upload-history"
    | "knowledge"
    | "datasets"
    | "surveillance"
    | "visualization"
    | "evaluation"
    | "assistant"
    | "reports"
    | "history"
    | "profile"
    | "settings";
  upcoming?: boolean;
}

export const DASHBOARD_NAV_GROUPS: DashboardNavGroup[] = [
  "MAIN",
  "VISUALISATION",
  "INTELLIGENCE",
  "ACCOUNT",
];

export const DASHBOARD_NAV_ITEMS: DashboardNavItem[] = [
  { label: "Overview", href: "/dashboard", group: "MAIN", iconKey: "overview" },
  {
    label: "Research Workspace",
    href: "/workspace",
    group: "MAIN",
    iconKey: "workspace",
  },
  {
    label: "Upload Research Data",
    href: "/upload",
    group: "MAIN",
    iconKey: "upload",
  },
  {
    label: "Upload History",
    href: "/uploads/history",
    group: "MAIN",
    iconKey: "upload-history",
  },
  {
    label: "Nipah Knowledge Hub",
    href: "/knowledge",
    group: "MAIN",
    iconKey: "knowledge",
  },
  {
    label: "Dataset Registry",
    href: "/datasets",
    group: "MAIN",
    iconKey: "datasets",
  },
  {
    label: "3D Anatomy Explorer",
    href: "/visualization",
    group: "VISUALISATION",
    iconKey: "visualization",
  },
  {
    label: "Historical Surveillance",
    href: "/surveillance",
    group: "VISUALISATION",
    iconKey: "surveillance",
  },
  {
    label: "Evaluation Dashboard",
    href: "/evaluation",
    group: "VISUALISATION",
    iconKey: "evaluation",
  },
  {
    label: "AI Research Assistant",
    href: "/assistant",
    group: "INTELLIGENCE",
    iconKey: "assistant",
  },
  {
    label: "Report Centre",
    href: "/reports",
    group: "INTELLIGENCE",
    iconKey: "reports",
  },
  {
    label: "Research History",
    href: "/history",
    group: "ACCOUNT",
    iconKey: "history",
  },
  { label: "Profile", href: "/profile", group: "ACCOUNT", iconKey: "profile" },
  { label: "Settings", href: "/settings", group: "ACCOUNT", iconKey: "settings" },
];

function NavIcon({
  iconKey,
  className,
}: {
  iconKey: DashboardNavItem["iconKey"];
  className?: string;
}) {
  switch (iconKey) {
    case "overview":
      return <LayoutDashboard className={className} aria-hidden="true" />;
    case "workspace":
      return <FolderKanban className={className} aria-hidden="true" />;
    case "upload":
      return <UploadCloud className={className} aria-hidden="true" />;
    case "upload-history":
      return <FolderClock className={className} aria-hidden="true" />;
    case "knowledge":
      return <BookOpen className={className} aria-hidden="true" />;
    case "datasets":
      return <Database className={className} aria-hidden="true" />;
    case "surveillance":
      return <Activity className={className} aria-hidden="true" />;
    case "visualization":
      return <Box className={className} aria-hidden="true" />;
    case "evaluation":
      return <BarChart3 className={className} aria-hidden="true" />;
    case "assistant":
      return <Bot className={className} aria-hidden="true" />;
    case "reports":
      return <FileText className={className} aria-hidden="true" />;
    case "history":
      return <History className={className} aria-hidden="true" />;
    case "profile":
      return <User className={className} aria-hidden="true" />;
    case "settings":
      return <Settings className={className} aria-hidden="true" />;
  }
}

function getInitials(name: string | null | undefined, email: string): string {
  const source = (name ?? "").trim();
  if (source) {
    const parts = source.split(/\s+/).slice(0, 2);
    return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "BS";
  }
  return email.slice(0, 2).toUpperCase() || "BS";
}

function RealtimePill({ status }: { status: RealtimeConnectionStatus }) {
  const label =
    status === "subscribed"
      ? "Live sync"
      : status === "connecting"
        ? "Syncing..."
        : status === "reconnecting"
          ? "Reconnecting"
          : status === "error"
            ? "Sync offline"
            : "Sync standby";

  const tone =
    status === "subscribed"
      ? "border-teal-400/35 bg-teal-400/10 text-teal-200"
      : status === "error"
        ? "border-amber-400/35 bg-amber-500/10 text-amber-200"
        : "border-cyan-400/25 bg-cyan-400/10 text-cyan-200";

  return (
    <span
      title={`Supabase Realtime status: ${status}`}
      className={cn(
        "hidden items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] sm:inline-flex",
        tone,
      )}
    >
      <Radio
        className={cn("size-3", status === "subscribed" && "text-teal-300")}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}

interface DashboardShellProps {
  pageTitle: string;
  pageSubtitle?: string;
  userEmail: string;
  userName?: string | null;
  role?: UserRole | null;
  reducedMotion?: boolean;
  initialSearch?: string;
  enableRealtime?: boolean;
  isDemoMode?: boolean;
  demoSession?: DemoSession | null;
  children: ReactNode;
}

export function DashboardShell({
  pageTitle,
  pageSubtitle,
  userEmail,
  userName,
  role = null,
  reducedMotion = false,
  initialSearch = "",
  enableRealtime = true,
  isDemoMode = false,
  demoSession = null,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [demoOverrideName, setDemoOverrideName] = useState<string | null>(null);
  const [demoOverrideMotion, setDemoOverrideMotion] = useState<boolean | null>(
    null,
  );
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  const realtime = useBioScopeRealtime(enableRealtime && !isDemoMode);
  const resolvedName = demoOverrideName ?? userName;
  const resolvedReducedMotion = demoOverrideMotion ?? reducedMotion;
  const displayName = (resolvedName ?? "").trim() || userEmail;
  const initials = getInitials(resolvedName, userEmail);

  useEffect(() => {
    if (!isDemoMode || !demoSession) {
      return;
    }

    function syncDemoMeta() {
      if (!demoSession) return;
      const state = readDemoWorkspace(demoSession);
      setDemoOverrideName(state.fullName);
      setDemoOverrideMotion(state.preferences.reduced_motion);
    }

    syncDemoMeta();
    window.addEventListener(DEMO_WORKSPACE_EVENT, syncDemoMeta);
    return () => {
      window.removeEventListener(DEMO_WORKSPACE_EVENT, syncDemoMeta);
    };
  }, [isDemoMode, demoSession]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        setProfileMenuOpen(false);
      }
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    const target = trimmed
      ? `/workspace?q=${encodeURIComponent(trimmed)}`
      : "/workspace";
    router.push(target);
  }

  function renderSidebarContent(collapsed: boolean, isMobile = false) {
    return (
      <div className="flex h-full flex-col justify-between gap-4 p-3">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 px-1.5 pt-1">
            <Link
              href="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-w-0 items-center gap-2.5 text-slate-100"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/20 to-teal-500/20 text-cyan-300">
                <Microscope className="size-5" aria-hidden="true" />
              </span>
              {!collapsed ? (
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-semibold tracking-tight">
                    BioScope
                  </span>
                  <span className="truncate font-mono text-[10px] tracking-widest text-cyan-300/80 uppercase">
                    Nipah Intelligence
                  </span>
                </span>
              ) : null}
            </Link>

            {isMobile ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setSidebarCollapsed((prev) => !prev)}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {collapsed ? (
                  <PanelLeftOpen className="size-4 text-cyan-300" aria-hidden="true" />
                ) : (
                  <PanelLeftClose className="size-4 text-slate-400" aria-hidden="true" />
                )}
              </Button>
            )}
          </div>

          <nav aria-label="Dashboard navigation" className="space-y-4">
            {DASHBOARD_NAV_GROUPS.map((groupName) => {
              const items = DASHBOARD_NAV_ITEMS.filter(
                (item) => item.group === groupName,
              );
              return (
                <div key={groupName} className="space-y-1">
                  {!collapsed ? (
                    <p className="px-2.5 pb-0.5 font-mono text-[10px] font-semibold tracking-widest text-slate-500 uppercase">
                      {groupName}
                    </p>
                  ) : null}
                  {items.map((item) => {
                    const isActive =
                      pathname === item.href ||
                      (item.href === "/workspace" &&
                        pathname.startsWith("/projects/"));

                    if (item.upcoming) {
                      return (
                        <span
                          key={item.href}
                          aria-disabled="true"
                          title={`${item.label} — Upcoming module`}
                          className={cn(
                            "flex cursor-not-allowed items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs text-slate-500 select-none",
                            collapsed && "justify-center px-2",
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <NavIcon
                              iconKey={item.iconKey}
                              className="size-4 shrink-0"
                            />
                            {!collapsed ? (
                              <span className="truncate">{item.label}</span>
                            ) : null}
                          </span>
                          {!collapsed ? (
                            <span className="rounded-full border border-slate-700 bg-slate-900/80 px-1.5 py-0.5 font-mono text-[9px] tracking-wider text-slate-400 uppercase">
                              Upcoming
                            </span>
                          ) : null}
                        </span>
                      );
                    }

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        aria-current={isActive ? "page" : undefined}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          "flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors",
                          collapsed && "justify-center px-2",
                          isActive
                            ? "border border-cyan-400/30 bg-cyan-400/12 text-cyan-200"
                            : "text-slate-300 hover:bg-[#10203a] hover:text-slate-100",
                        )}
                      >
                        <NavIcon
                          iconKey={item.iconKey}
                          className={cn(
                            "size-4 shrink-0",
                            isActive ? "text-cyan-300" : "text-slate-400",
                          )}
                        />
                        {!collapsed ? (
                          <span className="truncate">{item.label}</span>
                        ) : null}
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-cyan-400/15 pt-3">
          <form action={signOutAction}>
            <button
              type="submit"
              title={collapsed ? "Logout" : undefined}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-red-500/10 hover:text-red-200",
                collapsed && "justify-center px-2",
              )}
            >
              <LogOut className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
              {!collapsed ? <span>Logout</span> : null}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion={resolvedReducedMotion ? "always" : "user"}>
      <div className="flex min-h-screen w-full overflow-x-hidden bg-background text-foreground">
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            "hidden shrink-0 border-r border-cyan-400/15 bg-[#081224]/95 transition-[width] duration-200 lg:block",
            sidebarCollapsed ? "w-[74px]" : "w-64",
          )}
        >
          <div className="sticky top-0 h-screen overflow-y-auto">
            {renderSidebarContent(sidebarCollapsed)}
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen ? (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              aria-hidden="true"
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
            />
            <aside
              aria-label="Mobile navigation drawer"
              className="relative z-10 h-full w-72 max-w-[85vw] border-r border-cyan-400/20 bg-[#081224] shadow-2xl"
            >
              {renderSidebarContent(false, true)}
            </aside>
          </div>
        ) : null}

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-cyan-400/15 bg-[#060d1b]/88 backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation menu"
                  aria-expanded={mobileMenuOpen}
                  className="lg:hidden"
                >
                  <Menu className="size-4" aria-hidden="true" />
                </Button>
                <div className="min-w-0">
                  <h1 className="truncate text-base font-semibold tracking-tight text-slate-50 sm:text-lg">
                    {pageTitle}
                  </h1>
                  {pageSubtitle ? (
                    <p className="hidden truncate text-xs text-slate-400 sm:block">
                      {pageSubtitle}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-1 items-center justify-end gap-2 sm:gap-3">
                <form
                  onSubmit={handleSearchSubmit}
                  className="hidden max-w-xs flex-1 items-center md:flex"
                  role="search"
                >
                  <label htmlFor="topbar-project-search" className="sr-only">
                    Search research projects
                  </label>
                  <div className="relative w-full">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="topbar-project-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search projects..."
                      className="h-9 w-full rounded-lg border border-cyan-400/20 bg-[#0b172c] pr-3 pl-8 text-xs text-slate-100 placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </form>

                {isDemoMode ? (
                  <Badge variant="amber" className="text-[10px]">
                    Demo Mode
                  </Badge>
                ) : (
                  <RealtimePill status={realtime.status} />
                )}

                <div ref={profileMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((prev) => !prev)}
                    aria-haspopup="menu"
                    aria-expanded={profileMenuOpen}
                    className="flex items-center gap-2 rounded-xl border border-cyan-400/20 bg-[#0b172c] px-2.5 py-1.5 text-left transition-colors hover:border-cyan-400/40"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400/25 to-teal-400/25 font-mono text-xs font-semibold text-cyan-200">
                      {initials}
                    </span>
                    <span className="hidden min-w-0 flex-col sm:flex">
                      <span className="max-w-[140px] truncate text-xs font-medium text-slate-100">
                        {displayName}
                      </span>
                      {role ? (
                        <span className="text-[10px] text-teal-300">
                          {ROLE_LABELS[role]}
                        </span>
                      ) : null}
                    </span>
                    <ChevronDown
                      className="size-3.5 text-slate-400"
                      aria-hidden="true"
                    />
                  </button>

                  {profileMenuOpen ? (
                    <div
                      role="menu"
                      aria-label="User profile menu"
                      className="absolute right-0 mt-2 w-60 rounded-xl border border-cyan-400/20 bg-[#0b172c] p-2 shadow-2xl"
                    >
                      <div className="border-b border-cyan-400/15 px-2.5 py-2">
                        <p className="truncate text-xs font-semibold text-slate-100">
                          {displayName}
                        </p>
                        <p className="truncate font-mono text-[11px] text-slate-400">
                          {userEmail}
                        </p>
                        {isDemoMode ? (
                          <p className="mt-0.5 text-[10px] text-amber-300/90">
                            Unverified demo display email
                          </p>
                        ) : null}
                        {role ? (
                          <Badge variant="teal" className="mt-1.5 text-[10px]">
                            {ROLE_LABELS[role]}
                          </Badge>
                        ) : null}
                      </div>

                      <div className="mt-1 space-y-0.5">
                        <Link
                          href="/profile"
                          role="menuitem"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-200 hover:bg-cyan-400/10"
                        >
                          <User className="size-3.5 text-cyan-300" aria-hidden="true" />
                          Profile
                        </Link>
                        <Link
                          href="/settings"
                          role="menuitem"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-200 hover:bg-cyan-400/10"
                        >
                          <Settings className="size-3.5 text-cyan-300" aria-hidden="true" />
                          Settings
                        </Link>
                        <form action={signOutAction}>
                          <button
                            type="submit"
                            role="menuitem"
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-red-200 hover:bg-red-500/10"
                          >
                            <LogOut className="size-3.5" aria-hidden="true" />
                            Logout
                          </button>
                        </form>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Mobile search row */}
            <form
              onSubmit={handleSearchSubmit}
              className="border-t border-cyan-400/10 px-4 py-2 md:hidden"
              role="search"
            >
              <label htmlFor="mobile-project-search" className="sr-only">
                Search research projects
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="mobile-project-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search research projects..."
                  className="h-9 w-full rounded-lg border border-cyan-400/20 bg-[#0b172c] pr-3 pl-8 text-xs text-slate-100 placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </form>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="space-y-6"
            >
              {children}
            </motion.div>
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
