import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getSupabaseConfig } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { DbError } from "@/lib/errors";

/** The verified user (checked with the auth server), or null. */
export const getUser = cache(async () => {
  if (!getSupabaseConfig()) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user;
});

/** For pages: returns the user, client and profile, or redirects to login. */
export const requireUser = cache(async () => {
  const user = await getUser();
  if (!user) redirect("/login");
  const supabase = await createClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  if (error) throw new DbError(error);
  return { user, supabase, profile };
});
