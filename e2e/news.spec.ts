import { expect, test } from "@playwright/test";
import { E2E, service } from "./env";
import { login, makePng } from "./fixtures";

test("a news post with a poster and a Register button", async ({ page }) => {
  const title = `${E2E.prefix}Orientation ${Date.now()}`;
  const form = "https://docs.google.com/forms/d/e/example/viewform";
  await login(page, E2E.admin.email, E2E.admin.password);
  await page.goto("/admin/news/new");

  await page.getByLabel("Headline").fill(title);
  await page.getByLabel(/^Text/).fill("Come meet the team. **Thursday, 6 PM.**");
  // A tall poster: it must be shown whole, not cropped.
  await page.locator("#f-cover_path").setInputFiles({ name: "poster.png", mimeType: "image/png", buffer: makePng(800, 1000, [216, 27, 122]) });
  await expect(page.getByRole("button", { name: "Replace photo" })).toBeVisible({ timeout: 30_000 });
  await page.getByLabel(/Describe the photo/).fill("Orientation poster: Thursday 6 PM");

  // A button label without a link is refused.
  await page.getByLabel("Button text").fill("Register now");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Add the link the button should open.")).toBeVisible();
  await page.getByLabel("Button link").fill(form);
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page).toHaveURL(/\/admin\/news\/[0-9a-f-]{36}\?created=1/);

  const { data: post } = await service().from("announcements").select("slug, cover_path").eq("title", title).single();
  await page.goto(`/news/${post!.slug}`);
  const poster = page.getByRole("img", { name: "Orientation poster: Thursday 6 PM" });
  await expect(poster).toBeVisible();
  // Shown at its own shape (taller than wide), so nothing on the poster is cut off.
  const box = await poster.boundingBox();
  expect(box!.height).toBeGreaterThan(box!.width);
  const button = page.getByRole("link", { name: /Register now/ });
  await expect(button).toHaveAttribute("href", form);
  await expect(button).toHaveAttribute("target", "_blank");
  // Shared links preview the poster.
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", new RegExp(post!.cover_path!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));

  await service().storage.from("media").remove([post!.cover_path!]);
});
