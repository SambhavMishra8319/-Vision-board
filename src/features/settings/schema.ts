import { z } from "zod";
import { ASPIRATIONS } from "@/lib/constants";
import { isValidTimezone } from "@/lib/dates";
import { categorySchema } from "@/lib/validation";

const timezone = z.string().max(64).refine(isValidTimezone, "Choose a valid timezone.");
const theme = z.enum(["light", "dark", "system"]);
const full_name = z.string().trim().min(1, "Enter your name.").max(80);
const bio = z.string().trim().max(280, "Keep it under 280 characters.");
const life_categories = z.array(categorySchema).max(12);
const aspirations = z.array(z.string().trim().min(1).max(80)).max(ASPIRATIONS.length + 5);

export const profileSchema = z.object({ full_name, bio, timezone });
export type ProfileInput = z.infer<typeof profileSchema>;
export const focusSchema = z.object({ life_categories, aspirations });
export const themeSchema = z.object({ theme });
export type Theme = z.infer<typeof theme>;
export const notificationSchema = z.object({ tasks: z.boolean(), habits: z.boolean(), goals: z.boolean() });
export const avatarSchema = z.object({ path: z.string().max(200).nullable() });
export const onboardingSchema = z.object({ full_name, bio, timezone, life_categories, aspirations, theme });
export type OnboardingInput = z.infer<typeof onboardingSchema>;
export const deleteAccountSchema = z.object({ confirm: z.literal("DELETE") });
