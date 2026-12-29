import { test as base, expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { getTestEnv } from "../helpers/test-env";

const env = getTestEnv();
export const admin = createClient(env.url, env.secretKey, { auth: { persistSession: false } });

export type Account = { id: string; email: string; password: string };

export async function createAccount(name = "Asha Rao"): Promise<Account> {
  const account = { email: `e2e-${crypto.randomUUID()}@example.test`, password: `pw-${crypto.randomUUID()}` };
  const { data, error } = await admin.auth.admin.createUser({ ...account, email_confirm: true, user_metadata: { full_name: name } });
  if (error) throw error;
  await admin.from("profiles").update({ onboarded_at: new Date().toISOString(), timezone: "Asia/Kolkata", theme: "light" }).eq("id", data.user.id);
  return { id: data.user.id, ...account };
}
export const removeAccount = (id: string) => admin.auth.admin.deleteUser(id);

export async function login(page: Page, account: Account) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL("**/dashboard");
}

/** Follows the newest link sent to an address, read from the local mail catcher. */
export async function emailLink(address: string): Promise<string> {
  if (!env.mailUrl) throw new Error("No mail catcher available");
  let link: string | undefined;
  await expect(async () => {
    const list = await (await fetch(`${env.mailUrl}/api/v1/search?query=${encodeURIComponent(`to:${address}`)}`)).json();
    const message = await (await fetch(`${env.mailUrl}/api/v1/message/${list.messages[0].ID}`)).json();
    link = message.HTML.match(/href="([^"]+)"/)?.[1].replaceAll("&amp;", "&");
    expect(link).toBeTruthy();
  }).toPass({ timeout: 15_000 });
  return link!;
}

/** `page` signed in as a fresh account that is removed afterwards. Fails on page errors. */
export const test = base.extend<{ account: Account; app: Page }>({
  account: async ({}, provide) => {
    const account = await createAccount();
    await provide(account);
    await removeAccount(account.id);
  },
  app: async ({ page, account }, provide) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await login(page, account);
    await provide(page);
    expect(errors).toEqual([]);
  },
});
export { expect };
