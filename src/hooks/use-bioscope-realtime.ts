"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export type RealtimeConnectionStatus =
  | "connecting"
  | "subscribed"
  | "reconnecting"
  | "unconfigured"
  | "error";

export interface BioScopeRealtimeState {
  status: RealtimeConnectionStatus;
  lastEventAt: string | null;
}

/**
 * Subscribes to authorized Supabase Realtime changes on projects and research_reports,
 * refreshes Next.js server data on updates, and cleans up channels cleanly on unmount.
 */
export function useBioScopeRealtime(enabled = true): BioScopeRealtimeState {
  const router = useRouter();
  const [status, setStatus] = useState<RealtimeConnectionStatus>(() => {
    if (!enabled) {
      return "unconfigured";
    }
    return createSupabaseBrowserClient() ? "connecting" : "unconfigured";
  });
  const [lastEventAt, setLastEventAt] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      return;
    }

    const channel = supabase
      .channel("bioscope-workspace-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "projects" },
        () => {
          setLastEventAt(new Date().toISOString());
          router.refresh();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "research_reports" },
        () => {
          setLastEventAt(new Date().toISOString());
          router.refresh();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "publications" },
        () => {
          setLastEventAt(new Date().toISOString());
          router.refresh();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "aggregate_surveillance" },
        () => {
          setLastEventAt(new Date().toISOString());
          router.refresh();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "uploaded_documents" },
        () => {
          setLastEventAt(new Date().toISOString());
          router.refresh();
        },
      )
      .subscribe((subscriptionStatus) => {
        if (subscriptionStatus === "SUBSCRIBED") {
          setStatus("subscribed");
        } else if (
          subscriptionStatus === "CHANNEL_ERROR" ||
          subscriptionStatus === "TIMED_OUT"
        ) {
          setStatus("error");
        } else if (subscriptionStatus === "CLOSED") {
          setStatus("reconnecting");
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [enabled, router]);

  return { status, lastEventAt };
}
