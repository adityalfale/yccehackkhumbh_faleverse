"use client";

import { useEffect, useState } from "react";
import type { DemoSession } from "@/lib/demo/session";
import {
  createInitialDemoWorkspace,
  DEMO_WORKSPACE_EVENT,
  readDemoWorkspace,
  type DemoWorkspaceState,
} from "@/lib/demo/storage";

/**
 * React hook subscribing to isolated browser localStorage state for a Demo Mode session.
 */
export function useDemoWorkspace(demoSession: DemoSession | null) {
  const [workspace, setWorkspace] = useState<DemoWorkspaceState | null>(() =>
    demoSession ? createInitialDemoWorkspace(demoSession) : null,
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (!demoSession) {
      return;
    }

    function syncFromStorage() {
      if (!demoSession) return;
      setWorkspace(readDemoWorkspace(demoSession));
      setHydrated(true);
    }

    syncFromStorage();
    window.addEventListener(DEMO_WORKSPACE_EVENT, syncFromStorage);
    window.addEventListener("storage", syncFromStorage);

    return () => {
      window.removeEventListener(DEMO_WORKSPACE_EVENT, syncFromStorage);
      window.removeEventListener("storage", syncFromStorage);
    };
  }, [demoSession]);

  return { workspace, hydrated };
}
