import { admin, createAccount, emailLink, expect, login, removeAccount, test } from "./fixtures";

test("private pages and APIs need a session", async ({ page, request }) => {
  for (const path of ["/dashboard", "/boards", "/journal", "/settings", "/onboarding"]) {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path)}`));
  }
  expect((await request.get("/api/export")).status()).toBe(401);
  expect((await request.get("/api/journal")).status()).toBe(401);
});

test("signup, email confirmation, onboarding, logout and login", async ({ page }) => {
  const email = `signup-${crypto.randomUUID()}@example.test`;
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your vision, in motion.");
  await page.getByRole("banner").getByRole("link", { name: "Get Started" }).click();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Tell us your name.")).toBeVisible();
  await page.getByLabel("Name").fill("Mira Sen");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-1");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();

  await page.goto(await emailLink(email));
  await expect(page).toHaveURL(/\/onboarding/);
  await page.getByRole("button", { name: "Let's begin" }).click();
  await expect(page.getByLabel("Name")).toHaveValue("Mira Sen");
  await expect(page.getByLabel("Timezone")).toHaveValue(/Asia\/(Kolkata|Calcutta)/);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Travel" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Travel the world" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByText("Light", { exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("radio", { name: /Travel Dreams/ })).toBeChecked();
  await page.getByRole("button", { name: "Skip for now" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Mira");

  const { data } = await admin.from("profiles").select("id, life_categories, aspirations, theme").eq("full_name", "Mira Sen").order("created_at", { ascending: false }).limit(1).single();
  expect(data).toMatchObject({ life_categories: ["travel"], aspirations: ["Travel the world"], theme: "light" });

  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/journal");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("That email and password don't match.")).toBeVisible();
  await page.getByLabel("Password").fill("correct-horse-1");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/journal/);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Journal" })).toBeVisible();
  await removeAccount(data!.id);
});

test("forgotten password can be reset by email", async ({ page }) => {
  const account = await createAccount();
  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  // The login page has an Email field too, so wait for the right one.
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await page.getByLabel("Email").fill(account.email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();
  await page.goto(await emailLink(account.email));
  await expect(page).toHaveURL(/\/reset-password/);
  await page.getByLabel("New password", { exact: true }).fill("a-brand-new-one");
  await page.getByLabel("Confirm new password").fill("a-brand-new-one");
  await page.getByRole("button", { name: "Set new password" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.context().clearCookies();
  await login(page, { ...account, password: "a-brand-new-one" });
  await removeAccount(account.id);
});

test("a stale email link explains itself", async ({ page }) => {
  await page.goto("/auth/callback?code=bogus&next=https://evil.example");
  await expect(page).toHaveURL(/localhost:3217\/login\?error=link/);
  await expect(page.getByText(/link has expired/)).toBeVisible();
});

test("forms can't lose input or leak a password before the page is interactive", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL: "http://localhost:3217" });
  const page = await context.newPage();
  await page.goto("/login");
  await expect(page.getByLabel("Password")).toBeDisabled();
  await expect(page.getByRole("button", { name: "Log in" })).toBeDisabled();
  await expect(page.locator("form")).toHaveAttribute("method", "post");
  await context.close();
});

test("a device still signed in to a deleted account gets the login page, not a redirect loop", async ({ page }) => {
  const gone = await createAccount("Gone");
  const other = await createAccount("Still here");
  await login(page, gone);
  await removeAccount(gone.id);

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();

  await login(page, other);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Still");
  await page.goto("/login");
  await expect(page).toHaveURL(/\/dashboard/);
  await removeAccount(other.id);
});
