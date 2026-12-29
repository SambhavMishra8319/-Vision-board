import { z } from "zod";
import { dateSchema } from "@/lib/validation";

export const journalSchema = z.object({
  entry_date: dateSchema,
  title: z.string().trim().max(160),
  content: z.string().trim().min(1, "Write a few words first.").max(20000, "Entries can be up to 20,000 characters."),
  mood: z.enum(["great", "good", "okay", "low", "rough"]).nullable(),
});
export type JournalInput = z.infer<typeof journalSchema>;
export const updateJournalSchema = journalSchema.extend({ id: z.uuid() });
