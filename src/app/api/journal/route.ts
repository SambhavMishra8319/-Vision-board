import { type NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { isDateString } from "@/lib/dates";
import { pageRange } from "@/lib/pages";
import { createClient } from "@/lib/supabase/server";

const PAGE = 20;

/** Paged, searchable journal entries for the signed-in user. */
export async function GET(request: NextRequest) {
  if (!(await getUser())) return NextResponse.json({ error: "Log in again to continue." }, { status: 401 });
  const params = request.nextUrl.searchParams;
  const page = Math.max(1, Math.min(10_000, Number(params.get("page")) || 1));
  const q = (params.get("q") ?? "").slice(0, 100).trim();
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";

  const supabase = await createClient();
  let query = supabase
    .from("journal_entries")
    .select("id, entry_date, title, content, mood, created_at, updated_at", { count: "exact" });
  if (q) {
    // Quoted for PostgREST's or() syntax, then escaped for LIKE.
    const like = q.replace(/[\\%_]/g, "\\$&");
    const quoted = `"%${like.replace(/["\\]/g, "\\$&")}%"`;
    query = query.or(`title.ilike.${quoted},content.ilike.${quoted}`);
  }
  if (isDateString(from)) query = query.gte("entry_date", from);
  if (isDateString(to)) query = query.lte("entry_date", to);
  const { data, error, count } = await query
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id")
    .range(...pageRange(page, PAGE));
  if (error && error.code !== "PGRST103") {
    console.error("[journal]", error.code, error.message);
    return NextResponse.json({ error: "Could not load your journal." }, { status: 500 });
  }
  const headers = { "Cache-Control": "private, no-store" };
  return NextResponse.json(
    { entries: data ?? [], nextPage: (count ?? 0) > page * PAGE ? page + 1 : null, count: count ?? 0 },
    { headers },
  );
}
