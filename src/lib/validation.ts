import { z } from "zod";
import { CATEGORY_IDS } from "./constants";
import { isDateString } from "./dates";

export const idSchema = z.object({ id: z.uuid() });
export const categorySchema = z.enum(CATEGORY_IDS);
export const prioritySchema = z.enum(["low", "medium", "high"]);
export const dateSchema = z.string().refine(isDateString, "Enter a valid date.");

/** An empty date input means "no date". */
export const optionalDate = z
  .string()
  .nullable()
  .transform((v) => v || null)
  .refine((v) => v === null || isDateString(v), "Enter a valid date.");

/** Select inputs can't hold null, so "none" stands for no selection. */
export const optionalId = z
  .string()
  .nullable()
  .transform((v) => (v && v !== "none" ? v : null))
  .pipe(z.uuid().nullable());
