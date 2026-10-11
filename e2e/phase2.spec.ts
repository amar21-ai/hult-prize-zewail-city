import { expect, test } from "@playwright/test";
import { E2E, service } from "./env";
import { login, makePng } from "./fixtures";

test.describe.configure({ mode: "serial" });

const stamp = Date.now();
const startupName = `${E2E.prefix}Startup ${stamp}`;
const newsTitle = `${E2E.prefix}News ${stamp}`;

async function fillContact(page: import("@playwright/test").Page, n: number) {
  await page.getByLabel("Your name").fill(`${E2E.prefix}Visitor`);
  await page.getByLabel("Your email").fill(`visitor${n}@hult-zc.test`);
  await page.getByLabel("Message", { exact: true }).fill(`Hello, this is test message number ${n}.`);
  // The form ignores submissions faster than a human could type.
  await page.waitForTimeout(2700);
  await page.getByRole("button", { name: "Send message" }).click();
}

test("contact form: validates, sends to the admin, ignores bots, rate-limits", async ({ page }) => {
  await page.goto("/faq");
  await page.waitForTimeout(2700);
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Tell us your name.")).toBeVisible();

  await fillContact(page, 1);
  await expect(page.getByText("Thanks! Your message is on its way.")).toBeVisible();

  // Honeypot filled: pretends to succeed, stores nothing.
  await page.goto("/faq");
  await page.locator("#c-website").fill("spam.example", { force: true });
  await fillContact(page, 99);
  await expect(page.getByText("Thanks! Your message is on its way.")).toBeVisible();

  for (const n of [2, 3]) {
    await page.goto("/faq");
    await fillContact(page, n);
    await expect(page.getByText("Thanks! Your message is on its way.")).toBeVisible();
  }
  await page.goto("/faq");
  await fillContact(page, 4);
  await expect(page.getByText("You've sent a few messages already.")).toBeVisible();

  const { data } = await service().from("contact_messages").select("email").like("email", "%@hult-zc.test").order("created_at");
  expect(data?.map((m) => m.email)).toEqual(["visitor1@hult-zc.test", "visitor2@hult-zc.test", "visitor3@hult-zc.test"]);

  await login(page, E2E.admin.email, E2E.admin.password);
  await page.goto("/admin/messages");
  await expect(page.getByText("Hello, this is test message number 1.")).toBeVisible();
});

test("startup appears publicly only with consent", async ({ page }) => {
  await login(page, E2E.editor.email, E2E.editor.password);
  await page.goto("/admin/startups/new");
  await page.getByLabel("Startup name").fill(startupName);
  await page.getByLabel("One-line tagline").fill("Clean water sensors for small farms");
  await page.getByLabel("Problem").fill("Farmers can't test water quality cheaply.");
  await page.getByRole("button", { name: "Add link" }).click();
  await page.getByLabel("Link 1 name").fill("Website");
  await page.getByLabel("Link 1 address").fill("https://example.org");
  await page.getByLabel("Choose photos").setInputFiles([{ name: "s.png", mimeType: "image/png", buffer: makePng(900, 600, [255, 122, 184]) }]);
  await page.getByLabel(/Describe photo 1/).fill("Prototype sensor on a table");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page).toHaveURL(/\/admin\/startups\/[0-9a-f-]{36}\?created=1/);

  const { data: row } = await service().from("startups").select("slug, status, show_publicly").eq("name", startupName).single();
  expect(row).toMatchObject({ status: "published", show_publicly: false });
  expect((await page.request.get(`/startups/${row!.slug}`)).status()).toBe(404);

  await page.getByText("The team agreed to be shown publicly").click();
  await page.getByRole("button", { name: "Save & keep published" }).click();
  await expect(page.getByText("Published. It's live on the site.")).toBeVisible();

  await page.context().clearCookies();
  await page.goto(`/startups/${row!.slug}`);
  await expect(page.getByRole("heading", { name: startupName })).toBeVisible();
  await expect(page.getByRole("link", { name: "Website" })).toHaveAttribute("href", "https://example.org");
  await expect(page.getByRole("img", { name: "Prototype sensor on a table" })).toBeVisible();
  await page.goto("/startups");
  await expect(page.getByText(startupName)).toBeVisible();
});

test("news gets a publish date and shows on the home page", async ({ page }) => {
  await login(page, E2E.admin.email, E2E.admin.password);
  await page.goto("/admin/news/new");
  await page.getByLabel("Headline").fill(newsTitle);
  await page.getByRole("textbox", { name: /^Text/ }).fill("Applications are **open**. <script>alert(1)</script>");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page).toHaveURL(/\/admin\/news\/[0-9a-f-]{36}/);

  const { data } = await service().from("announcements").select("slug, published_at").eq("title", newsTitle).single();
  expect(data?.published_at).toBeTruthy();

  await page.context().clearCookies();
  await page.goto(`/news/${data!.slug}`);
  await expect(page.getByRole("heading", { name: newsTitle })).toBeVisible();
  await expect(page.locator("strong", { hasText: "open" })).toBeVisible();
  // Raw HTML in markdown is never rendered.
  expect(await page.locator("article script").count()).toBe(0);
  await page.goto("/");
  await expect(page.getByText(newsTitle)).toBeVisible();
});

test("competition stays hidden until published, then shows results", async ({ page }) => {
  const db = service();
  const { data: season } = await db.from("seasons").select("id").eq("is_current", true).single();
  await db.from("seasons").update({ competition_published: false }).eq("id", season!.id);

  await login(page, E2E.admin.email, E2E.admin.password);
  expect((await page.request.get("/competition")).status()).toBe(404);

  // Competition-day event, published.
  const { data: event } = await db
    .from("events")
    .insert({ season_id: season!.id, type: "competition_day", title: `${E2E.prefix}Campus final ${stamp}`, slug: `e2e-final-${stamp}`, status: "published", date: new Date().toISOString() })
    .select("id")
    .single();

  await page.goto("/admin/competition");
  await page.getByRole("button", { name: "Add finalist" }).click();
  await page.getByRole("combobox").last().selectOption({ label: startupName });
  await page.getByLabel("Placement").fill("1");
  await page.getByLabel("Award").fill("Campus winner");
  await page.getByRole("button", { name: "Save results" }).click();
  await expect(page.getByText("Results saved.")).toBeVisible();

  await page.getByRole("button", { name: "Make the Competition section public" }).click();
  await expect(page.getByText("The Competition section is now public.")).toBeVisible();

  await page.context().clearCookies();
  await page.goto("/competition");
  await expect(page.getByRole("heading", { name: startupName })).toBeVisible();
  await expect(page.getByText("Campus winner")).toBeVisible();

  await db.from("events").delete().eq("id", event!.id);
});
