import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getPublicEnvConfig } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * Returns a browser-side Supabase client using public configuration, or null when unconfigured.
 */
export function createSupabaseBrowserClient(): SupabaseClient<Database> | null {
  const { supabaseUrl, supabaseAnonKey } = getPublicEnvConfig();
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  return createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
}
