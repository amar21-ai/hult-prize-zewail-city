import { expect, test, type Page } from "@playwright/test";
import { E2E, service } from "./env";
import { login } from "./fixtures";

test.describe.configure({ mode: "serial" });

const name = `${E2E.prefix}Nour ${Date.now()}`;
const email = `nour-${Date.now()}@hult-zc.test`;
let manageUrl = "";

async function waitLikeAHuman(page: Page) {
  await page.waitForTimeout(2700); // forms ignore submissions faster than a person could type
}

test.beforeAll(async () => {
  await service().from("seasons").update({ team_board_open: true }).eq("is_current", true);
});

test("join form refuses missing consent and emails in the contact field", async ({ page }) => {
  await page.goto("/find-a-team/join");
  await page.getByText("Looking for teammates", { exact: true }).click();
  await page.getByLabel("Your name", { exact: true }).fill(name);
  await page.getByLabel("Your email", { exact: true }).fill(email);
  await page.getByLabel("What are you looking for?", { exact: true }).fill("A designer and someone good with numbers for a clean-water idea");
  await page.getByText("My Instagram handle").click();
  await page.getByLabel("Profile link or handle", { exact: true }).fill("me@gmail.com");
  await waitLikeAHuman(page);
  await page.getByRole("button", { name: "Send for review" }).click();
  await expect(page.getByText("Please tick the consent box to continue.")).toBeVisible();
  await expect(page.getByText("Use a public profile link or handle, not an email or phone number.")).toBeVisible();
  const { count } = await service().from("participants").select("id", { count: "exact", head: true }).eq("email", email);
  expect(count).toBe(0);
});

test("a new post waits for review and is not public", async ({ page }) => {
  await page.goto("/find-a-team/join");
  await page.getByText("Looking for teammates", { exact: true }).click();
  await page.getByLabel("Your name", { exact: true }).fill(name);
  await page.getByLabel("Your email", { exact: true }).fill(email);
  await page.getByLabel("School", { exact: true }).fill("Engineering");
  await page.getByLabel("Interests", { exact: true }).fill("water, health,  water ");
  await page.getByLabel("What are you looking for?", { exact: true }).fill("A designer and someone good with numbers for a clean-water idea");
  await page.getByText(/I agree that my name/).click();
  await waitLikeAHuman(page);
  await page.getByRole("button", { name: "Send for review" }).click();
  await expect(page.getByText("Thanks! Your post is waiting for review.")).toBeVisible();
  manageUrl = (await page.getByRole("link", { name: /find-a-team\/manage\// }).getAttribute("href"))!;
  expect(manageUrl).toMatch(/^\/find-a-team\/manage\/[A-Za-z0-9_-]{20,}$/);

  const { data } = await service().from("team_seekers").select("status, interests, contact_method, contact_value").eq("display_name", name).single();
  expect(data).toMatchObject({ status: "pending", interests: ["water", "health"], contact_method: "relay", contact_value: null });

  await page.goto("/find-a-team");
  await expect(page.getByText(name)).toHaveCount(0);
  await page.goto(manageUrl);
  await expect(page.getByText("Waiting for review")).toBeVisible();
});

test("an editor approves it; the board shows it without any email", async ({ page }) => {
  await login(page, E2E.editor.email, E2E.editor.password);
  await page.goto("/admin/find-a-team");
  const card = page.getByRole("listitem").filter({ hasText: name });
  await expect(card.getByText(email)).toBeVisible(); // staff can see it, to pass on messages
  await card.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: name })).toHaveCount(0);

  await page.context().clearCookies();
  const res = await page.goto("/find-a-team");
  await expect(page.getByRole("heading", { name })).toBeVisible();
  const html = (await res!.text()) + (await page.content());
  expect(html).not.toContain(email);
  expect(html).not.toMatch(/@hult-zc\.test/);
});

test("visitors message through the club; staff see it in the inbox", async ({ page }) => {
  await page.goto("/find-a-team");
  await page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name }) })
    .getByRole("link", { name: "Message through the club" })
    .click();
  await expect(page.getByRole("heading", { name: `Message ${name}` })).toBeVisible();
  expect(await page.content()).not.toContain(email);
  await page.getByLabel("Your name", { exact: true }).fill(`${E2E.prefix}Founder`);
  await page.getByLabel("Your email", { exact: true }).fill("founder@hult-zc.test");
  await page.getByLabel("Message", { exact: true }).fill("Hi! We need a designer for our team. Want to chat?");
  await waitLikeAHuman(page);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Sent! We'll pass it on.")).toBeVisible();

  await login(page, E2E.admin.email, E2E.admin.password);
  await page.goto("/admin/find-a-team?tab=messages");
  const msg = page.getByRole("listitem").filter({ hasText: "We need a designer" });
  await expect(msg).toBeVisible();
  await expect(msg.getByRole("link", { name: "Forward by email" })).toHaveAttribute("href", new RegExp(`^mailto:${email}`));
  await msg.getByRole("button", { name: "Mark as forwarded" }).click();
  await expect(msg.getByRole("button", { name: /Forwarded/ })).toBeVisible();
});

test("the participant removes their own post with the private link", async ({ page }) => {
  await page.goto(manageUrl);
  await expect(page.getByText("Live on the board")).toBeVisible();
  await page.getByRole("button", { name: "Remove my post", exact: true }).click();
  await expect(page.getByText("Done. Your post is gone.")).toBeVisible();
  await page.goto("/find-a-team");
  await expect(page.getByRole("heading", { name })).toHaveCount(0);

  await page.goto(manageUrl);
  await page.getByRole("button", { name: "Remove my post and delete my registration" }).click();
  await expect(page.getByText("Done. Your post and registration are deleted.")).toBeVisible();
  const { count } = await service().from("participants").select("id", { count: "exact", head: true }).eq("email", email);
  expect(count).toBe(0);
});

test("when an admin closes the board, only registration is offered", async ({ page }) => {
  await login(page, E2E.admin.email, E2E.admin.password);
  await page.goto("/admin/find-a-team");
  await page.getByRole("button", { name: "Close the board" }).click();
  await expect(page.getByText("The board is closed for new posts.").first()).toBeVisible();

  await page.context().clearCookies();
  await page.goto("/find-a-team");
  await expect(page.getByText(/The board is closed for this season/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Post on the board" })).toHaveCount(0);
  await page.goto("/find-a-team/join");
  await expect(page.getByLabel("What are you looking for?", { exact: true })).toHaveCount(0);
});
