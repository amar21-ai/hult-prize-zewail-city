import { expect, test } from "@playwright/test";
import { E2E, service } from "./env";
import { login } from "./fixtures";

test("a mentor gets roles in the admin, a card in the directory and their own page", async ({ page }) => {
  const name = `${E2E.prefix}Mentor ${Date.now()}`;
  await login(page, E2E.admin.email, E2E.admin.password);
  await page.goto("/admin/people/new");
  await page.locator("#f-name").fill(name);
  await page.getByRole("checkbox", { name: "Mentor" }).check();
  await page.getByRole("checkbox", { name: "Judge" }).check();
  await page.locator("#f-headline").fill("Founder at Example Labs");
  await page.locator("#f-bio").fill("Built two startups and mentors early teams on customer discovery.");
  await page.locator("#f-link").fill("https://www.linkedin.com/in/example");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page).toHaveURL(/\/admin\/people\/[0-9a-f-]{36}\?created=1/);

  const { data } = await service().from("people").select("slug, roles").eq("name", name).single();
  expect(data!.roles).toEqual(["mentor", "judge"]);

  // The directory card shows name, title and roles, and opens the person's page.
  await page.goto("/people");
  const card = page.getByRole("link").filter({ hasText: name });
  await expect(card).toContainText("Founder at Example Labs");
  await expect(card).toContainText("Mentor");
  await expect(card).not.toContainText("customer discovery");
  await card.click();
  await expect(page).toHaveURL(new RegExp(`/people/${data!.slug}$`));
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(page.getByText("mentors early teams on customer discovery")).toBeVisible();
  await expect(page.getByText("Judge", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /View profile/ })).toHaveAttribute("href", "https://www.linkedin.com/in/example");
});
