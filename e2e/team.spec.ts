import { expect, test } from "@playwright/test";
import { E2E, service } from "./env";
import { login, makePng } from "./fixtures";

test.describe.configure({ mode: "serial" });

const stamp = Date.now();
const committee = `${E2E.prefix}Media ${stamp}`;
const head = `${E2E.prefix}Coordinator ${stamp}`;
const deputy = `${E2E.prefix}Deputy ${stamp}`;
let committeeId = "";

test.beforeAll(async () => {
  const db = service();
  const { data: season } = await db.from("seasons").select("id").eq("is_current", true).single();
  const { data, error } = await db.from("committees").insert({ season_id: season!.id, name: committee, sort_order: 99 }).select("id").single();
  if (error) throw error;
  committeeId = data.id;
});

test("board members save with an empty Order, and Add another keeps the committee", async ({ page }) => {
  await login(page, E2E.admin.email, E2E.admin.password);
  await page.goto("/admin/team/new");

  await page.getByLabel("Full name").fill(head);
  await page.getByLabel("Role").fill("Media & Content Coordinator");
  // A head without a committee is refused (it would land at the top of the chart).
  await page.getByText("Committee head", { exact: true }).click();
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Pick the committee this person heads, or untick Committee head.")).toBeVisible();
  await page.getByRole("combobox", { name: /^Committee/ }).selectOption(committeeId);
  await page.locator("#f-photo_path").setInputFiles({ name: "face.png", mimeType: "image/png", buffer: makePng(900, 600, [216, 27, 122]) });
  // A wide photo opens the square cropper: move it, then confirm.
  const cropper = page.getByRole("dialog", { name: "Position the photo" });
  await expect(cropper).toBeVisible();
  await cropper.getByRole("application").press("ArrowRight");
  await cropper.getByRole("button", { name: "Use this photo" }).click();
  await expect(page.getByRole("button", { name: "Replace photo" })).toBeVisible({ timeout: 30_000 });
  const preview = page.locator("img[src*='/team/']").first();
  await expect.poll(() => preview.evaluate((i: HTMLImageElement) => i.naturalWidth > 0 && i.naturalWidth === i.naturalHeight)).toBe(true);
  // Portraits sit next to the name, so no description is asked for.
  await expect(page.getByLabel("Describe the photo")).toHaveCount(0);

  // Order is left empty on purpose.
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page).toHaveURL(/\/admin\/team\/[0-9a-f-]{36}\?created=1/);

  const { data: saved } = await service().from("board_members").select("sort_order, photo_alt, photo_path, is_lead, committee_id").eq("name", head).single();
  expect(saved).toMatchObject({ sort_order: 0, photo_alt: head, is_lead: true, committee_id: committeeId });

  // A saved photo can be re-positioned later.
  await page.getByRole("button", { name: "Adjust position" }).click();
  await expect(cropper).toBeVisible();
  await cropper.getByRole("button", { name: "Use this photo" }).click();
  await expect(cropper).toBeHidden();
  await expect(page.locator(`img[src*='${saved!.photo_path}']`)).toHaveCount(0, { timeout: 30_000 });
  await page.getByRole("button", { name: "Save & keep published" }).click();
  await expect(page.getByText("Published. It's live on the site.")).toBeVisible();
  await service().storage.from("media").remove([saved!.photo_path]); // the replaced file

  await page.getByRole("link", { name: "Add another board member" }).click();
  await expect(page).toHaveURL(/\/admin\/team\/new\?/);
  await expect(page.getByLabel("Full name")).toHaveValue("");
  await expect(page.getByRole("combobox", { name: /^Committee/ })).toHaveValue(committeeId);

  await page.getByLabel("Full name").fill(deputy);
  await page.getByLabel("Role").fill("Deputy Media & Content");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page).toHaveURL(/\/admin\/team\/[0-9a-f-]{36}\?created=1/);
});

test("the team page shows the board as an org chart", async ({ page }) => {
  await page.goto("/team");
  const chart = page.getByRole("group", { name: "Organization chart" });
  await expect(chart.getByText(head)).toBeVisible();
  await expect(chart.getByText(deputy)).toBeVisible();
  // The head sits above the deputy in the committee's branch.
  const headBox = await chart.getByText(head).boundingBox();
  const deputyBox = await chart.getByText(deputy).boundingBox();
  expect(headBox!.y).toBeLessThan(deputyBox!.y);
});
