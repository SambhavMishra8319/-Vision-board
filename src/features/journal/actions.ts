"use server";

import { runAction } from "@/lib/action";
import { unwrap } from "@/lib/errors";
import { idSchema } from "@/lib/validation";
import { journalSchema, updateJournalSchema } from "./schema";

/* The journal list is cached on the client with TanStack Query, which refetches after each change. */

export async function createEntry(input: unknown) {
  return runAction(journalSchema, input, async ({ supabase }, values) =>
    unwrap(await supabase.from("journal_entries").insert(values).select("id").single()),
  );
}

export async function updateEntry(input: unknown) {
  return runAction(updateJournalSchema, input, async ({ supabase }, { id, ...values }) =>
    unwrap(await supabase.from("journal_entries").update(values).eq("id", id).select("id").single()),
  );
}

export async function deleteEntry(input: unknown) {
  return runAction(idSchema, input, async ({ supabase }, { id }) =>
    unwrap(await supabase.from("journal_entries").delete().eq("id", id).select("id").single()),
  );
}
