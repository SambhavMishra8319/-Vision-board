import fs from "node:fs";
import { admin, expect, test } from "./fixtures";

test("goals: create, milestones drive progress, filter, delete", async ({ app: page }) => {
  await page.goto("/goals");
  await page.getByRole("button", { name: "New goal" }).first().click();
  await page.getByLabel("Title").fill("Run a half marathon");
  await page.getByLabel("Start date").fill("2026-05-01");
  await page.getByLabel("Target date").fill("2026-04-01");
  await page.getByRole("button", { name: "Create goal" }).click();
  await expect(page.getByText("The target date must be after the start date.")).toBeVisible();
  await page.getByLabel("Target date").fill("2027-10-01");
  await page.getByRole("button", { name: "Create goal" }).click();
  await page.getByRole("link", { name: /Run a half marathon/ }).click();

  for (const title of ["Run 5k", "Run 10k"]) {
    await page.getByRole("button", { name: "Add milestone" }).click();
    await page.getByLabel("Title").fill(title);
    await page.getByRole("dialog").getByRole("button", { name: "Add milestone" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("checkbox", { name: title })).toBeVisible();
  }
  await page.getByRole("checkbox", { name: "Run 5k" }).click();
  await expect(page.getByTestId("goal-progress")).toHaveText("50%");
  await expect(page.getByText("In progress")).toBeVisible();
  await page.getByRole("checkbox", { name: "Run 10k" }).click();
  await expect(page.getByTestId("goal-progress")).toHaveText("100%");
  await expect(page.getByText("Completed", { exact: true }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("goal-progress")).toHaveText("100%");

  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Title").fill("Run a marathon");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "Run a marathon" })).toBeVisible();

  await page.goto("/goals?status=paused");
  await expect(page.getByText("No goals match")).toBeVisible();
  await page.goto("/analytics");
  await expect(page.getByRole("link", { name: "Run a marathon" })).toBeVisible();
  await page.getByRole("link", { name: "Run a marathon" }).click();
  await page.getByRole("button", { name: "Delete goal" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("Set your first goal")).toBeVisible();
});

test("habits: check in once per day, streak, calendar, pause", async ({ app: page, account }) => {
  await page.goto("/habits");
  await page.getByRole("button", { name: "New habit" }).first().click();
  await page.getByRole("button", { name: "Meditation" }).click();
  await page.getByRole("button", { name: "Add habit" }).click();
  await expect(page.getByRole("heading", { name: "Meditation" })).toBeVisible();

  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Meditation" }).click();
  const count = async () => (await admin.from("habit_logs").select("id").eq("user_id", account.id)).data!.length;
  await expect.poll(count).toBe(1);
  await page.goto("/habits");
  await expect(page.getByText("Current streak").locator("..")).toContainText("1 day");
  await page.getByRole("button", { name: "Options for Meditation" }).click();
  await page.getByRole("menuitem", { name: "Calendar" }).click();
  await expect(page.getByText(/1 in total/)).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { pressed: true }).click();
  await expect.poll(count).toBe(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Options for Meditation" }).click();
  await page.getByRole("menuitem", { name: "Pause" }).click();
  await expect(page.getByText("Paused", { exact: true })).toBeVisible();
});

test("tasks: create, views, complete, edit, delete", async ({ app: page, account }) => {
  await admin.from("tasks").insert({ user_id: account.id, title: "Old bill", due_date: "2020-01-01" });
  await page.goto("/tasks?view=today");
  await page.getByRole("button", { name: "New task" }).click();
  await page.getByLabel("Task", { exact: true }).fill("Call the studio");
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByRole("checkbox", { name: "Call the studio" })).toBeVisible();
  await expect(page.getByText("Old bill")).toHaveCount(0);
  await page.getByRole("link", { name: "Overdue", exact: true }).click();
  await expect(page.getByText("Old bill")).toBeVisible();
  await page.getByRole("button", { name: "Reminders (2)" }).click();
  await expect(page.getByText("1 task overdue")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("checkbox", { name: "Old bill" }).click();
  await expect(page.getByText("You're all caught up.")).toBeVisible();
  await page.getByRole("link", { name: "Completed", exact: true }).click();
  await page.getByRole("button", { name: "Options for Old bill" }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await page.getByLabel("Task", { exact: true }).fill("Older bill");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.getByRole("button", { name: "Options for Older bill" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("Finished tasks will collect here.")).toBeVisible();
});

test("journal: write, search, edit, delete", async ({ app: page }) => {
  await page.goto("/journal");
  for (const [title, text] of [["Rain", "Walked 100% of the way, \"soaked\""], ["Sun", "Quiet morning"]]) {
    await page.getByRole("button", { name: "New entry" }).first().click();
    await page.getByLabel("Title (optional)").fill(title);
    await page.getByRole("button", { name: /Good/ }).click();
    await page.getByLabel("Entry", { exact: true }).fill(text);
    await page.getByRole("button", { name: "Save entry" }).click();
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
  }
  await page.getByLabel("Search entries").fill('100% of the way, "so');
  await expect(page.getByText("Quiet morning")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Rain" })).toBeVisible();
  await page.getByRole("button", { name: "Options for Rain" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("No entries match")).toBeVisible();
  await page.getByLabel("Search entries").fill("");
  await page.getByRole("button", { name: "Options for Sun" }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await page.getByLabel("Entry", { exact: true }).fill("Loud evening");
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByText("Loud evening")).toBeVisible();
});

test("assistant stays honest when no provider is configured", async ({ app: page }) => {
  await page.goto("/assistant");
  await expect(page.getByText("The assistant isn't connected")).toBeVisible();
  await expect(page.getByRole("button", { name: "Suggest goals" })).toBeDisabled();
});

test("settings: profile, theme, password, export, account deletion", async ({ app: page, account }) => {
  await page.goto("/settings");
  await page.getByLabel("Name").fill("Asha R");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await page.getByText("Dark", { exact: true }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);

  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  await page.getByLabel("Profile photo").setInputFiles({ name: "a.png", mimeType: "image/png", buffer: png });
  await expect(page.getByText("Photo updated.")).toBeVisible();

  await page.getByLabel("Current password").fill("wrong-password");
  await page.getByLabel("New password", { exact: true }).fill("another-good-one");
  await page.getByLabel("Confirm new password").fill("another-good-one");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Your current password is incorrect.")).toBeVisible();
  await page.getByLabel("Current password").fill(account.password);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed.")).toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download my data" }).click();
  const data = JSON.parse(fs.readFileSync(await (await download).path(), "utf8"));
  expect(data).toMatchObject({ email: account.email, profile: { full_name: "Asha R", theme: "dark" }, goals: [] });

  await page.getByRole("button", { name: "Delete account" }).click();
  await page.getByLabel(/Type DELETE/).fill("DELETE");
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(page).toHaveURL("http://localhost:3217/");
  expect((await admin.auth.admin.getUserById(account.id)).data.user).toBeNull();
  expect((await admin.storage.from("avatars").list(account.id)).data).toEqual([]);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});
