import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { canvasDocSchema } from "@/features/studio/lib/schema";
import { getUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const MAX_BYTES = 1_000_000;
const bodySchema = z.object({ version: z.number().int().positive(), canvas: canvasDocSchema });

const fail = (status: number, error: string, extra = {}) => NextResponse.json({ error, ...extra }, { status });

/**
 * Autosave endpoint. A route handler rather than a server action, because actions
 * are queued one at a time and re-render the page after each call.
 */
export async function PUT(request: NextRequest, { params }: RouteContext<"/api/boards/[id]">) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && new URL(origin).host !== host) return fail(403, "Cross-origin request blocked.");

  const user = await getUser();
  if (!user) return fail(401, "Your session has expired. Log in again to save.");

  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return fail(404, "This board no longer exists.");

  const text = await request.text();
  if (text.length > MAX_BYTES) return fail(413, "This board is too large to save. Remove some elements.");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return fail(400, "Invalid request.");
  }
  const body = bodySchema.safeParse(json);
  if (!body.success) return fail(422, body.error.issues[0].message);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vision_boards")
    .update({ canvas: body.data.canvas })
    .eq("id", id)
    .eq("version", body.data.version)
    .select("version, updated_at")
    .maybeSingle();
  if (error) {
    console.error("[boards] save", error.code, error.message);
    return fail(500, "Could not save right now.");
  }
  if (data) return NextResponse.json(data);

  // Nothing matched: either someone else saved first, or the board is gone / not ours.
  const current = await supabase.from("vision_boards").select("version").eq("id", id).maybeSingle();
  if (current.error) return fail(500, "Could not save right now.");
  if (!current.data) return fail(404, "This board no longer exists.");
  return fail(409, "This board was changed in another tab or device.", { version: current.data.version });
}
