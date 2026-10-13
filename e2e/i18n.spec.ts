import { expect, test } from "@playwright/test";

test("Arabic pages are right-to-left with Arabic navigation and /ar links", async ({ page }) => {
  await page.goto("/ar");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "الفعاليات" })).toHaveAttribute("href", "/ar/events");
  await expect(nav.getByRole("link", { name: "ابحث عن فريق" })).toHaveAttribute("href", "/ar/find-a-team");

  await nav.getByRole("link", { name: "الأكاديمية" }).click();
  await expect(page).toHaveURL(/\/ar\/academy$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("الأكاديمية");
  await expect(page.getByRole("heading", { name: "المسار المفتوح" })).toBeVisible();
  // Admin content shows its Arabic version on the Arabic site.
  await expect(page.getByRole("heading", { name: /عقلية ريادة الأعمال/ })).toBeVisible();
  await expect(page.getByText("Entrepreneurial Mindset")).toHaveCount(0);
});

test("the language switch keeps you on the same page", async ({ page }) => {
  await page.goto("/academy");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "اقرأ هذه الصفحة بالعربية" }).click();
  await expect(page).toHaveURL(/\/ar\/academy$/);
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Read this page in English" }).click();
  await expect(page).toHaveURL(/\/academy$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("/en URLs redirect to the clean English URL", async ({ page }) => {
  await page.goto("/en/events");
  await expect(page).toHaveURL(/localhost:\d+\/events$/);
});

test("form errors come back in the page's language", async ({ page }) => {
  await page.goto("/ar/faq");
  await page.waitForTimeout(2700);
  await page.getByRole("button", { name: "إرسال الرسالة" }).click();
  await expect(page.getByText("اكتب اسمك.")).toBeVisible();
});

test("unknown pages show a localized 404", async ({ page }) => {
  const res = await page.goto("/ar/does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "لا شيء هنا" })).toBeVisible();
  const en = await page.goto("/does-not-exist");
  expect(en?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Nothing here" })).toBeVisible();
});
