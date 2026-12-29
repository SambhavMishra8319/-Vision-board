import fs from "node:fs";
import type { Page } from "@playwright/test";
import { admin, createAccount, expect, login, removeAccount, test } from "./fixtures";

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

async function newBoard(page: Page, template: string, name: string) {
  await page.goto("/boards");
  await page.getByRole("button", { name: "New board" }).first().click();
  await page.getByRole("dialog").getByText(template, { exact: true }).click();
  await page.getByLabel("Board name").fill(name);
  await page.getByRole("button", { name: "Create board" }).click();
  await page.waitForURL(/\/boards\/[0-9a-f-]{36}/);
  await expect(page.locator("canvas").first()).toBeVisible();
  return page.url().split("/").pop()!;
}
const saved = (page: Page) => expect(page.getByTestId("save-status")).toHaveText("Saved");
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true }).click();
async function stored(id: string) {
  const { data } = await admin.from("vision_boards").select("canvas, version").eq("id", id).single();
  return data!;
}

test("edit, autosave, undo and reopen a board", async ({ app: page }) => {
  const id = await newBoard(page, "Blank Canvas", "My first board");
  await page.getByRole("button", { name: "Heading" }).click();
  await page.getByLabel("Text", { exact: true }).fill("Open a small studio");
  await page.getByRole("button", { name: "Add star" }).click();
  await saved(page);
  await expect.poll(async () => (await stored(id)).canvas.elements.length).toBe(2);

  await page.getByRole("button", { name: "Undo" }).click();
  await expect.poll(async () => (await stored(id)).canvas.elements.length).toBe(1);
  await page.getByRole("button", { name: "Redo" }).click();
  await expect.poll(async () => (await stored(id)).canvas.elements.length).toBe(2);

  await page.reload();
  await tab(page, "Layers");
  await page.getByRole("button", { name: "Open a small studio" }).click();
  await expect(page.getByLabel("Text", { exact: true })).toHaveValue("Open a small studio");
});

test("manipulate elements with the mouse, keyboard and panel", async ({ app: page }) => {
  const id = await newBoard(page, "Blank Canvas", "Moves");
  await page.getByRole("button", { name: "Add rect" }).click();
  await saved(page);
  const first = (await stored(id)).canvas.elements[0];

  const box = (await page.locator("canvas").first().boundingBox())!;
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(center.x, center.y);
  await page.mouse.down();
  await page.mouse.move(center.x + 60, center.y + 40, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => (await stored(id)).canvas.elements[0].x).toBeGreaterThan(first.x + 40);

  // Drag the bottom-right handle to resize.
  const zoom = (box.width - 72) / 1600;
  const el = (await stored(id)).canvas.elements[0];
  const corner = { x: box.x + 36 + (el.x + el.width) * zoom, y: box.y + 36 + (el.y + el.height) * zoom };
  await page.mouse.move(corner.x, corner.y);
  await page.mouse.down();
  await page.mouse.move(corner.x + 50, corner.y + 50, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => (await stored(id)).canvas.elements[0].width).toBeGreaterThan(el.width + 30);

  await page.keyboard.press("Shift+ArrowRight");
  const rotation = page.getByLabel("Rotation");
  await rotation.fill("30");
  await rotation.press("Enter");
  await page.getByRole("button", { name: "Fill #4b8a8a" }).click();
  await expect.poll(async () => (await stored(id)).canvas.elements[0]).toMatchObject({ rotation: 30, fill: "#4b8a8a" });

  await page.getByRole("button", { name: "Duplicate element" }).click();
  await page.getByRole("button", { name: "Send to back" }).click();
  await expect.poll(async () => (await stored(id)).canvas.elements.length).toBe(2);
  await page.locator("body").press("Delete");
  await expect.poll(async () => (await stored(id)).canvas.elements.length).toBe(1);

  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.getByRole("button", { name: "Fit board to screen" }).click();
  await tab(page, "Canvas");
  await page.getByRole("button", { name: "Dots" }).click();
  await page.getByLabel("Width").first().fill("1500");
  await page.getByLabel("Width").first().press("Enter");
  await expect.poll(async () => (await stored(id)).canvas).toMatchObject({ width: 1500, background: { pattern: "dots" } });
});

test("double-click edits text on the canvas", async ({ app: page }) => {
  const id = await newBoard(page, "Blank Canvas", "Inline");
  await page.getByRole("button", { name: "Heading" }).click();
  const box = (await page.locator("canvas").first().boundingBox())!;
  await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  await page.getByLabel("Edit text").fill("Typed in place");
  await page.keyboard.press("Control+Enter");
  await expect.poll(async () => (await stored(id)).canvas.elements[0]?.text).toBe("Typed in place");
});

test("upload photos, export, duplicate and delete", async ({ app: page, account }) => {
  const id = await newBoard(page, "Dream Life", "With photos");
  await page.getByLabel("Choose a photo").setInputFiles({ name: "me.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByRole("button", { name: "Replace photo" })).toBeVisible();
  await saved(page);
  const files = async (board: string) => (await admin.storage.from("board-assets").list(`${account.id}/${board}`)).data!;
  expect(await files(id)).toHaveLength(1);

  await page.getByLabel("Choose a photo").setInputFiles({ name: "x.svg", mimeType: "image/svg+xml", buffer: Buffer.from("<svg/>") });
  await expect(page.getByText("Use a JPG, PNG or WebP image.")).toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export PNG" }).click();
  const png = fs.readFileSync(await (await download).path());
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([3200, 2000]);

  await page.getByRole("button", { name: "Board options" }).click();
  await page.getByRole("menuitem", { name: "Duplicate board" }).click();
  await page.waitForURL((url) => url.pathname.startsWith("/boards/") && !url.pathname.endsWith(id));
  const copyId = page.url().split("/").pop()!;
  expect(await files(copyId)).toHaveLength(1);

  await page.goto("/boards");
  await page.getByRole("button", { name: "Options for With photos", exact: true }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("link", { name: "Open With photos", exact: true })).toHaveCount(0);
  await expect.poll(async () => (await files(id)).length).toBe(0);
  expect(await files(copyId)).toHaveLength(1);

  await page.getByLabel("Search boards").fill("zzz");
  await expect(page.getByText("No boards match")).toBeVisible();
  await page.getByLabel("Search boards").fill("copy");
  await expect(page.getByRole("link", { name: "Open With photos (copy)" })).toBeVisible();
});

test("offline edits survive a reload and conflicts are not overwritten silently", async ({ app: page }) => {
  const id = await newBoard(page, "Blank Canvas", "Resilient");
  await page.route("**/api/boards/*", (route) => route.abort());
  await page.getByRole("button", { name: "Heading" }).click();
  await expect(page.getByText(/You seem to be offline/)).toBeVisible();
  page.on("dialog", (d) => void d.accept());
  await page.reload();
  await page.unroute("**/api/boards/*");
  await page.getByRole("button", { name: "Restore them" }).click();
  await saved(page);
  await expect.poll(async () => (await stored(id)).canvas.elements.length).toBe(1);

  const { canvas } = await stored(id);
  await admin.from("vision_boards").update({ canvas: { ...canvas, width: 1300 } }).eq("id", id);
  await page.getByRole("button", { name: "Add heart" }).click();
  await expect(page.getByText(/changed in another tab/)).toBeVisible();
  expect((await stored(id)).canvas.width).toBe(1300);
  await page.getByRole("button", { name: "Keep my version" }).click();
  await expect.poll(async () => (await stored(id)).canvas.elements.length).toBe(2);
});

test("another user's board is not reachable", async ({ app: page, browser }) => {
  const id = await newBoard(page, "Career Goals", "Private");
  const other = await createAccount("Other");
  const context = await browser.newContext({ baseURL: "http://localhost:3217" });
  const stranger = await context.newPage();
  await login(stranger, other);
  await stranger.goto(`/boards/${id}`);
  await expect(stranger.getByText("We couldn't find that page")).toBeVisible();
  const { canvas, version } = await stored(id);
  const attack = await stranger.request.put(`/api/boards/${id}`, { data: { version, canvas: { ...canvas, elements: [] } } });
  expect(attack.status()).toBe(404);
  expect((await stored(id)).canvas).toEqual(canvas);
  await context.close();
  await removeAccount(other.id);
});
