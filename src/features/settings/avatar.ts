import "server-only";
import type { Db } from "@/lib/supabase/server";

export async function avatarUrl(supabase: Db, path: string | null) {
  if (!path) return null;
  const { data, error } = await supabase.storage.from("avatars").createSignedUrl(path, 60 * 60 * 12);
  if (error) console.error("[avatar]", error.message);
  return data?.signedUrl ?? null;
}
