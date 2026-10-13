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
