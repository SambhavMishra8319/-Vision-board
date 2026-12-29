import { expect, test } from "./fixtures";

test("a dialog reopened while it is still closing is fresh and usable", async ({ app: page }) => {
  await page.goto("/journal");
  // Stretch the exit animation so the press reliably lands inside it.
  await page.addStyleTag({ content: '[data-slot="dialog-content"][data-state="closed"] { animation-duration: 3s !important; }' });
  const open = page.getByRole("button", { name: "New entry", includeHidden: true }).first();
  await open.click();
  await page.getByLabel("Title (optional)").fill("Abandoned");
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.locator('[data-slot="dialog-overlay"]')).toHaveCount(0);
  await expect(page.locator('[data-slot="dialog-content"][data-state="closed"]')).toHaveCount(1);

  await open.click();
  await page.waitForTimeout(500);
  await expect(page.locator('[data-slot="dialog-content"]')).toHaveAttribute("data-state", "open");
  await expect(page.getByLabel("Title (optional)")).toHaveValue("");
  await page.getByRole("button", { name: /Good/ }).click();

  // Pressing the backdrop still dismisses it.
  await page.mouse.click(5, 5);
  await expect(page.locator('[data-slot="dialog-content"][data-state="open"]')).toHaveCount(0);
});
