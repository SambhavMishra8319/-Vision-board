import { expect, test } from "./fixtures";

test("phone: no page scrolls sideways and navigation works", async ({ app: page }) => {
  for (const path of ["/", "/dashboard", "/boards", "/goals", "/habits", "/tasks", "/journal", "/analytics", "/assistant", "/settings"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("link", { name: "Goals" }).click();
  await expect(page).toHaveURL(/\/goals/);
});

test("phone: create and edit a board by touch", async ({ app: page }) => {
  await page.goto("/boards");
  await page.getByRole("button", { name: "New board" }).first().tap();
  await page.getByRole("dialog").getByText("Personal Growth", { exact: true }).tap();
  await page.getByRole("button", { name: "Create board" }).tap();
  await page.waitForURL(/\/boards\/[0-9a-f-]{36}/);
  await page.getByRole("button", { name: "Add", exact: true }).tap();
  await page.getByRole("button", { name: "Heading" }).tap();
  await page.getByRole("button", { name: "Edit", exact: true }).tap();
  await page.getByLabel("Text", { exact: true }).fill("From my phone");
  await expect(page.getByTestId("save-status")).toHaveText("Saved");
  await page.reload();
  await page.getByRole("button", { name: "Layers" }).tap();
  await expect(page.getByRole("button", { name: "From my phone" })).toBeVisible();
});
