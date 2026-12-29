import { z } from "zod";
import { categorySchema } from "@/lib/validation";

const title = z.string().trim().min(1, "Give your board a name.").max(120);

export const createBoardSchema = z.object({
  title,
  category: categorySchema,
  templateId: z.string().max(40),
  /** Custom size, only offered for a blank canvas. */
  size: z
    .object({
      width: z.number().int().min(200, "Width must be at least 200.").max(4000, "Width can be at most 4000."),
      height: z.number().int().min(200, "Height must be at least 200.").max(4000, "Height can be at most 4000."),
    })
    .optional(),
});
export const updateBoardSchema = z.object({ id: z.uuid(), title, category: categorySchema });
export const registerAssetSchema = z.object({
  boardId: z.uuid(),
  path: z.string().max(300),
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp"]),
  size: z.number().int().positive().max(10_485_760),
  width: z.number().int().positive().max(20_000),
  height: z.number().int().positive().max(20_000),
});
