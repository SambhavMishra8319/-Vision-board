import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import { getUser } from "@/lib/auth";
import { DbError, toUserMessage, UserError } from "@/lib/errors";
import { createClient, type Db } from "@/lib/supabase/server";
import type { ActionResult } from "@/types";

type Context = { supabase: Db; userId: string };

/**
 * Every mutation goes through here: authenticate, validate, run, map errors.
 * The user id always comes from the verified session, never from the input.
 */
export async function runAction<S extends z.ZodType, T>(
  schema: S,
  input: unknown,
  fn: (ctx: Context, data: z.output<S>) => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    const user = await getUser();
    if (!user) return { ok: false, error: "Your session has expired. Please log in again." };
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
    }
    const supabase = await createClient();
    return { ok: true, data: await fn({ supabase, userId: user.id }, parsed.data) };
  } catch (error) {
    unstable_rethrow(error);
    if (!(error instanceof UserError)) {
      console.error("[action]", error instanceof DbError ? `${error.code} ${error.message}` : error);
    }
    return { ok: false, error: toUserMessage(error) };
  }
}
