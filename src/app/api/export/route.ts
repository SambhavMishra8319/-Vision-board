import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { unwrap } from "@/lib/errors";
import { fetchAll } from "@/lib/pages";
import { createClient } from "@/lib/supabase/server";

const TABLES = [
  "vision_boards",
  "board_assets",
  "goals",
  "milestones",
  "habits",
  "habit_logs",
  "tasks",
  "journal_entries",
] as const;

/** Everything the signed-in user has stored, as a JSON download. */
export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Log in again to continue." }, { status: 401 });
  try {
    const supabase = await createClient();
    const profile = unwrap(await supabase.from("profiles").select("*").eq("id", user.id).single());
    const entries = await Promise.all(
      TABLES.map(async (table) => [
        table,
        await fetchAll<unknown>((from, to) => supabase.from(table).select("*").order("id").range(from, to)),
      ]),
    );
    const body = JSON.stringify(
      { exported_at: new Date().toISOString(), email: user.email, profile, ...Object.fromEntries(entries) },
      null,
      2,
    );
    return new NextResponse(body, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="vision-board-export-${new Date().toISOString().slice(0, 10)}.json"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("[export]", error instanceof Error ? error.message : "failed");
    return NextResponse.json({ error: "The export could not be created." }, { status: 500 });
  }
}
