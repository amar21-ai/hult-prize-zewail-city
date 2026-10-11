import { expect, test } from "@playwright/test";
import { E2E, service } from "./env";
import { login, makePng } from "./fixtures";

test.describe.configure({ mode: "serial" });

const title = `${E2E.prefix}Pitch clinic ${Date.now()}`;
let eventId = "";
let slug = "";

test("admin logs in and sees the dashboard", async ({ page }) => {
  await login(page, E2E.admin.email, E2E.admin.password);
  await expect(page.getByRole("heading", { name: `Hi, ${E2E.admin.name}` })).toBeVisible();
  await expect(page.getByRole("link", { name: "Users" })).toBeVisible();
});

test("admin adds an event with photos, saved as a draft", async ({ page }) => {
  await login(page, E2E.admin.email, E2E.admin.password);
  await page.goto("/admin/events/new");

  await page.getByText("Pitch clinic", { exact: true }).click();
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Date and time").fill("2026-10-01T18:00");
  await page.getByLabel("Place").fill("E2E Hall");
  await page.getByLabel("Summary").fill("Teams practised their pitches.");
  await page.getByRole("button", { name: "Add a point" }).click();
  await page.getByLabel("Point 1", { exact: true }).fill("Open with the problem");

  // Photos: confirm consent first, then upload two images.
  await page.getByText("People in new photos agreed to appear publicly.").click();
  await page.getByLabel("Choose photos").setInputFiles([
    { name: "one.png", mimeType: "image/png", buffer: makePng(2400, 1600, [216, 27, 122]) },
    { name: "two.png", mimeType: "image/png", buffer: makePng(800, 600, [42, 38, 99]) },
  ]);
  await expect(page.getByLabel(/Describe photo 2/)).toBeVisible({ timeout: 30_000 });

  // Alt text is required: saving without it shows inline errors.
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Describe this photo.").first()).toBeVisible();

  await page.getByLabel(/Describe photo 1/).fill("Magenta test pattern");
  await page.getByLabel(/Describe photo 2/).fill("Indigo test pattern");
  await page.getByLabel("Attendees").fill("42");
  await page.getByRole("button", { name: "Save draft" }).click();

  await expect(page).toHaveURL(/\/admin\/events\/[0-9a-f-]{36}\?created=1/);
  eventId = page.url().match(/events\/([0-9a-f-]{36})/)![1];

  const { data } = await service().from("events").select("slug, status, attendee_count, cover_image_id").eq("id", eventId).single();
  expect(data?.status).toBe("draft");
  expect(data?.attendee_count).toBe(42);
  expect(data?.cover_image_id).toBeTruthy();
  slug = data!.slug;

  const { data: images } = await service().from("event_images").select("path, width, height, alt").eq("event_id", eventId).order("sort_order");
  expect(images).toHaveLength(2);
  // Resized on the device: long side capped at 2000px, stored as WebP.
  expect(Math.max(images![0].width, images![0].height)).toBe(2000);
  expect(images![0].path).toMatch(/\.webp$/);
});

test("a draft is hidden from the public site", async ({ page }) => {
  const res = await page.goto(`/events/${slug}`);
  expect(res?.status()).toBe(404);
  await page.goto("/events");
  await expect(page.getByText(title)).toHaveCount(0);
});

test("admin previews, publishes, and the event appears publicly", async ({ page }) => {
  await login(page, E2E.admin.email, E2E.admin.password);
  await page.goto(`/admin/preview/events/${eventId}`);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  await page.goto(`/admin/events/${eventId}`);
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Published. It's live on the site.")).toBeVisible();

  await page.context().clearCookies();
  await page.goto(`/events/${slug}`);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText("Open with the problem")).toBeVisible();
  await expect(page.getByRole("img", { name: "Magenta test pattern" })).toBeVisible();
  await expect(page.getByText("42", { exact: true })).toBeVisible();

  await page.goto("/events");
  await expect(page.getByText(title)).toBeVisible();
});

test("editor can edit but cannot trash others' work or manage users", async ({ page }) => {
  await login(page, E2E.editor.email, E2E.editor.password);
  await expect(page.getByRole("link", { name: "Users" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Settings" })).toHaveCount(0);

  await page.goto("/admin/users");
  await expect(page).toHaveURL(/\/admin\?error=admins-only/);
  await expect(page.getByText("That page is for admins only.")).toBeVisible();

  await page.goto("/admin/events");
  const row = page.getByRole("listitem").filter({ hasText: title });
  await expect(row).toBeVisible();
  await expect(row.getByRole("button", { name: "Trash" })).toHaveCount(0);
  await expect(row.getByRole("button", { name: "Duplicate" })).toBeVisible();

  // Editors can still edit content.
  await row.getByRole("link").first().click();
  await page.getByLabel("Place").fill("E2E Hall B");
  await page.getByRole("button", { name: "Save & keep published" }).click();
  await expect(page.getByText("Published. It's live on the site.")).toBeVisible();
});

test("admin trashes the event, it disappears, and can be restored", async ({ page }) => {
  await login(page, E2E.admin.email, E2E.admin.password);
  await page.goto("/admin/events");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("listitem").filter({ hasText: title }).getByRole("button", { name: "Trash" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: title })).toHaveCount(0);

  const res = await page.request.get(`/events/${slug}`);
  expect(res.status()).toBe(404);

  await page.goto("/admin/trash");
  await page.getByRole("listitem").filter({ hasText: title }).getByRole("button", { name: "Restore" }).click();
  // The live trash may hold real items, so only check that ours left it.
  await expect(page.getByRole("listitem").filter({ hasText: title })).toHaveCount(0);

  await page.goto("/admin/audit");
  await expect(page.getByText(`“${title}”`).first()).toBeVisible();
});
