import { expect, test } from "@playwright/test";
import { E2E, service } from "./env";
import { login } from "./fixtures";

// Invites go through Supabase's real invite flow (not the test-account setup),
// which is what exposed invited users ending up with no role.
for (const role of ["Editor", "Admin"] as const) {
  test(`an invited ${role.toLowerCase()} gets that role straight away`, async ({ page }) => {
    const email = `e2e-invitee-${role.toLowerCase()}-${Date.now()}@hult-zc.test`;
    await login(page, E2E.admin.email, E2E.admin.password);
    await page.goto("/admin/users");
    await page.getByLabel("Name").fill(`${E2E.prefix}Invitee ${role}`);
    await page.getByLabel("Email").fill(email);
    await page.getByRole("radio", { name: role }).check();
    await page.getByRole("button", { name: "Invite", exact: true }).click();
    await expect(page.getByText(/Account created|Invite emailed/)).toBeVisible();

    const { data } = await service().from("profiles").select("role, display_name").eq("email", email).single();
    expect(data).toEqual({ role: role.toLowerCase(), display_name: `${E2E.prefix}Invitee ${role}` });
  });
}

test("an invite link still works after WhatsApp opens it for a preview", async ({ page, browser }) => {
  const email = `e2e-invitee-preview-${Date.now()}@hult-zc.test`;
  await login(page, E2E.admin.email, E2E.admin.password);
  await page.goto("/admin/users");
  await page.getByLabel("Name").fill(`${E2E.prefix}Invitee Preview`);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("radio", { name: "Editor" }).check();
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  const link = await page.getByLabel("Sign-in link").inputValue();
  const url = new URL(link);
  const local = `${url.pathname}${url.search}`;

  // A link preview bot fetches the page (and follows redirects) but never taps anything.
  const preview = await page.request.get(local, { headers: { "User-Agent": "WhatsApp/2.23" } });
  expect(preview.ok()).toBe(true);

  // The invitee, in their own browser, taps Continue and lands on Your account.
  const invitee = await browser.newContext();
  const p = await invitee.newPage();
  await p.goto(local);
  await expect(p.getByRole("heading", { name: "Welcome!" })).toBeVisible();
  await p.getByRole("button", { name: "Continue" }).click();
  await expect(p).toHaveURL(/\/admin\/account\?welcome=1/, { timeout: 30_000 });
  await invitee.close();
});
