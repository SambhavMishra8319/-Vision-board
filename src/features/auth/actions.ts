"use server";

import type { AuthError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { runAction } from "@/lib/action";
import { getSiteUrl, getSupabaseConfig } from "@/lib/env";
import { UserError } from "@/lib/errors";
import { safeNextPath } from "@/lib/routes";
import { createClient, type Db } from "@/lib/supabase/server";
import type { ActionResult } from "@/types";
import {
  changePasswordSchema,
  forgotSchema,
  loginSchema,
  newPasswordSchema,
  signupSchema,
} from "./schema";

const MESSAGES: Record<string, string> = {
  invalid_credentials: "That email and password don't match.",
  email_not_confirmed: "Confirm your email first. Check your inbox for the link.",
  weak_password: "Choose a stronger password.",
  same_password: "Your new password must be different from the current one.",
  over_request_rate_limit: "Too many attempts. Wait a minute and try again.",
  over_email_send_rate_limit: "Too many emails sent. Wait a few minutes and try again.",
  signup_disabled: "New signups are turned off right now.",
  user_banned: "This account is unavailable.",
};

function authMessage(error: AuthError) {
  const known = error.code && MESSAGES[error.code];
  if (!known) console.error("[auth]", error.code, error.status);
  return known || "We couldn't complete that. Please try again.";
}

/** Validates input and runs an auth call that does not need a session. */
async function guestAction<S extends z.ZodType, T>(
  schema: S,
  input: unknown,
  fn: (supabase: Db, data: z.output<S>) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  if (!getSupabaseConfig()) {
    return { ok: false, error: "Accounts aren't set up yet: Supabase is not configured." };
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  return fn(await createClient(), parsed.data);
}

export async function login(input: unknown, next?: string) {
  const result = await guestAction(loginSchema, input, async (supabase, data) => {
    const { error } = await supabase.auth.signInWithPassword(data);
    return error ? { ok: false, error: authMessage(error) } : { ok: true, data: undefined };
  });
  if (result.ok) redirect(safeNextPath(next));
  return result;
}

export async function signup(input: unknown) {
  const result = await guestAction(signupSchema, input, async (supabase, data) => {
    const { data: auth, error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: { full_name: data.fullName },
        emailRedirectTo: `${getSiteUrl()}/auth/callback?next=/onboarding`,
      },
    });
    // An existing address gets the same answer as a new one, so accounts can't be probed.
    if (error && error.code !== "user_already_exists") {
      return { ok: false, error: authMessage(error) };
    }
    return { ok: true, data: { signedIn: Boolean(auth.session) } };
  });
  if (result.ok && result.data.signedIn) redirect("/onboarding");
  return result;
}

export async function requestPasswordReset(input: unknown) {
  return guestAction(forgotSchema, input, async (supabase, { email }) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${getSiteUrl()}/auth/callback?next=/reset-password`,
    });
    return error ? { ok: false, error: authMessage(error) } : { ok: true, data: undefined };
  });
}

/** Used after following a recovery link, which already established a session. */
export async function setNewPassword(input: unknown) {
  return runAction(newPasswordSchema, input, async ({ supabase }, { password }) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new UserError(authMessage(error));
  });
}

export async function changePassword(input: unknown) {
  return runAction(changePasswordSchema, input, async ({ supabase }, { current, password }) => {
    const { data } = await supabase.auth.getUser();
    const email = data.user?.email;
    if (!email) throw new UserError("This account doesn't use a password.");
    const check = await supabase.auth.signInWithPassword({ email, password: current });
    if (check.error) {
      throw new UserError(
        check.error.code === "invalid_credentials"
          ? "Your current password is incorrect."
          : authMessage(check.error),
      );
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new UserError(authMessage(error));
  });
}

export async function logout() {
  if (getSupabaseConfig()) {
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "local" });
  }
  redirect("/login");
}
