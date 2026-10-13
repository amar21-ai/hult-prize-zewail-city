import { expect, test } from "@playwright/test";
import { E2E, service } from "./env";
import { login } from "./fixtures";

// The live inbox may hold real unread messages, so expectations come from the database.
const unread = async () => (await service().from("contact_messages").select("id", { count: "exact", head: true }).is("read_at", null)).count ?? 0;

test("the admin menu counts unread messages and updates when one is read", async ({ page }) => {
  const email = `badge-${Date.now()}@hult-zc.test`;
  await service().from("contact_messages").insert({ name: `${E2E.prefix}Badge check`, email, message: "Counter test message." });

  await login(page, E2E.admin.email, E2E.admin.password);
  const nav = page.getByRole("navigation", { name: "Admin" });
  const before = await unread();
  await expect(nav.getByRole("link", { name: `Messages (${before} new)`, exact: true })).toBeVisible();

  await page.goto("/admin/messages");
  const card = page.getByRole("listitem").filter({ hasText: email });
  await card.getByRole("button", { name: "Mark as read" }).click();
  const after = before - 1;
  await expect(nav.getByRole("link", { name: after > 0 ? `Messages (${after} new)` : "Messages", exact: true })).toBeVisible();
});
