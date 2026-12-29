"use server";

import { refresh } from "next/cache";
import type { z } from "zod";
import { runAction } from "@/lib/action";
import { DbError, unwrap, UserError } from "@/lib/errors";
import type { Db } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import {
  avatarSchema,
  deleteAccountSchema,
  focusSchema,
  notificationSchema,
  onboardingSchema,
  profileSchema,
  themeSchema,
} from "./schema";

type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];

const saveProfile = async (supabase: Db, userId: string, values: ProfileUpdate) =>
  void unwrap(await supabase.from("profiles").update(values).eq("id", userId).select("id").single());

function profileAction<S extends z.ZodType>(schema: S, toUpdate: (data: z.output<S>) => ProfileUpdate) {
  return (input: unknown) =>
    runAction(schema, input, async ({ supabase, userId }, data) => {
      await saveProfile(supabase, userId, toUpdate(data));
      refresh();
    });
}

export async function updateProfile(input: unknown) {
  return profileAction(profileSchema, (v) => v)(input);
}
export async function updateFocus(input: unknown) {
  return profileAction(focusSchema, (v) => v)(input);
}
export async function updateTheme(input: unknown) {
  return profileAction(themeSchema, (v) => v)(input);
}
export async function updateNotifications(input: unknown) {
  return profileAction(notificationSchema, (v) => ({ notification_prefs: v }))(input);
}

export async function completeOnboarding(input: unknown) {
  return runAction(onboardingSchema, input, async ({ supabase, userId }, values) => {
    await saveProfile(supabase, userId, { ...values, onboarded_at: new Date().toISOString() });
  });
}

/** Points the profile at an uploaded avatar (or none) and removes older files. */
export async function setAvatar(input: unknown) {
  return runAction(avatarSchema, input, async ({ supabase, userId }, { path }) => {
    if (path && !path.startsWith(`${userId}/`)) throw new UserError("That image isn't yours.");
    await saveProfile(supabase, userId, { avatar_path: path });
    const bucket = supabase.storage.from("avatars");
    const { data } = await bucket.list(userId, { limit: 100 });
    const stale = (data ?? []).map((f) => `${userId}/${f.name}`).filter((p) => p !== path);
    if (stale.length) await bucket.remove(stale);
    refresh();
  });
}

export async function deleteAccount(input: unknown) {
  return runAction(deleteAccountSchema, input, async ({ supabase, userId }) => {
    // Files first: once the account is gone nobody has permission to remove them.
    await removeAllFiles(supabase, userId);
    const { error } = await supabase.rpc("delete_own_account");
    if (error) throw new DbError(error);
    await supabase.auth.signOut({ scope: "local" });
  });
}

async function removeAllFiles(supabase: Db, userId: string) {
  for (const bucketId of ["avatars", "board-assets"]) {
    const bucket = supabase.storage.from(bucketId);
    // Storage lists one folder at a time; entries without an id are folders.
    const folders = [userId];
    while (folders.length) {
      const folder = folders.pop()!;
      for (let offset = 0; ; offset += 100) {
        const { data, error } = await bucket.list(folder, { limit: 100, offset });
        if (error) throw new Error(`Listing files failed: ${error.message}`);
        folders.push(...data.filter((e) => e.id === null).map((e) => `${folder}/${e.name}`));
        const files = data.filter((e) => e.id !== null).map((e) => `${folder}/${e.name}`);
        if (files.length) {
          const removed = await bucket.remove(files);
          if (removed.error) throw new Error(`Removing files failed: ${removed.error.message}`);
          offset -= files.length;
        }
        if (data.length < 100) break;
      }
    }
  }
}
