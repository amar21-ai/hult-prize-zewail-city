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

test("someone who only registers shows in the counter until the Registrations tab is opened", async ({ page }) => {
  const { data: season } = await service().from("seasons").select("id").eq("is_current", true).single();
  const email = `register-only-${Date.now()}@hult-zc.test`;
  await service().from("participants").insert({ season_id: season!.id, name: `${E2E.prefix}Register only`, email, consent: true });

  await login(page, E2E.admin.email, E2E.admin.password);
  const nav = page.getByRole("navigation", { name: "Admin" });
  await expect(nav.getByRole("link", { name: /^Find a team \(\d+ new\)$/ })).toBeVisible();

  await page.goto("/admin/find-a-team?tab=registrations");
  const row = page.getByRole("row").filter({ hasText: email });
  await expect(row.getByText("New", { exact: true })).toBeVisible();
  // Opening the tab marks it seen for the whole board.
  await expect.poll(async () => (await service().from("participants").select("seen_at").eq("email", email).single()).data?.seen_at).toBeTruthy();
});
