import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { cache } from "react";
import { requireSupabaseConfig } from "@/lib/env";
import type { Database } from "@/types/database";

export type Db = SupabaseClient<Database>;

/** Per-request client acting as the signed-in user, so RLS always applies. */
export const createClient = cache(async () => {
  const cookieStore = await cookies();
  const { url, key } = requireSupabaseConfig();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot write cookies; proxy.ts refreshes them instead.
        }
      },
    },
  });
});
