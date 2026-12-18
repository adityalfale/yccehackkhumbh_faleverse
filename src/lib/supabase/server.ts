import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getPublicEnvConfig } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * Creates a per-request server Supabase client bound to Next.js cookies, or null when unconfigured.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient<Database> | null> {
  const { supabaseUrl, supabaseAnonKey } = getPublicEnvConfig();
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot mutate response cookies directly; proxy.ts refreshes sessions.
        }
      },
    },
  });
}
