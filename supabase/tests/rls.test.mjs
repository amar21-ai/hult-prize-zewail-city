// Schema + RLS tests. Runs the real migrations and seed in PGlite (Postgres in
// WASM) with small Supabase stubs, then checks what each role can do.
// Run: npm run test:db
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

const root = join(import.meta.dirname, "..");
const read = (p) => readFileSync(join(root, p), "utf8");

let db;
const users = {};

async function createUser(email, { invited = true } = {}) {
  const { rows } = await db.query(
    "insert into auth.users (email, invited_at) values ($1, $2) returning id",
    [email, invited ? new Date().toISOString() : null],
  );
  return rows[0].id;
}

/** Run a query as a user id, or as an anonymous visitor when `user` is null. */
async function as(user, sql, params = []) {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user ?? ""]);
  await db.exec(`set role ${user ? "authenticated" : "anon"}`);
  try {
    return await db.query(sql, params);
  } finally {
    await db.exec("reset role");
    await db.query("select set_config('request.jwt.claim.sub', '', false)");
  }
}

const rejects = (promise, pattern) => assert.rejects(promise, pattern);

const seasonId = async () =>
  (await db.query("select id from public.seasons where is_current")).rows[0].id;

async function makeEvent(user, overrides = {}) {
  const e = {
    title: "Test event",
    slug: `test-${Math.random().toString(36).slice(2, 8)}`,
    status: "draft",
    type: "open_session",
    ...overrides,
  };
  const { rows } = await as(
    user,
    `insert into public.events (season_id, type, title, slug, status)
     values ($1, $2, $3, $4, $5) returning id`,
    [await seasonId(), e.type, e.title, e.slug, e.status],
  );
  return rows[0].id;
}

before(async () => {
  db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(read("tests/stubs.sql"));
  for (const file of readdirSync(join(root, "migrations")).sort()) {
    await db.exec(read(join("migrations", file)));
  }
  await db.exec(read("tests/grants.sql"));
  await db.exec(read("seed.sql"));

  users.admin = await createUser("admin@example.com", { invited: false }); // first user
  users.editor = await createUser("editor@example.com");
  users.editor2 = await createUser("editor2@example.com");
  users.stranger = await createUser("stranger@example.com", { invited: false });
});

test("seed contains only the briefed structure", async () => {
  const q = async (sql) => (await db.query(sql)).rows[0].n;
  assert.equal(await q("select count(*)::int n from public.seasons where is_current"), 1);
  assert.equal(await q("select count(*)::int n from public.committees"), 6);
  assert.equal(await q("select count(*)::int n from public.academy_sessions where track = 'open'"), 4);
  assert.equal(await q("select count(*)::int n from public.academy_sessions where track = 'team'"), 8);
  assert.equal(await q("select count(*)::int n from public.events"), 0);
  assert.equal(await q("select count(*)::int n from public.committees where description is not null"), 0);
});

test("first user is admin, invited users are editors, uninvited sign-ups get no role", async () => {
  const role = async (id) =>
    (await db.query("select role from public.profiles where id = $1", [id])).rows[0].role;
  assert.equal(await role(users.admin), "admin");
  assert.equal(await role(users.editor), "editor");
  assert.equal(await role(users.stranger), null);
});

test("anonymous visitors see published content only", async () => {
  await makeEvent(users.editor, { slug: "pub-event", status: "published" });
  await makeEvent(users.editor, { slug: "draft-event", status: "draft" });
  const trashed = await makeEvent(users.editor, { slug: "trashed-event", status: "published" });
  await as(users.editor, "update public.events set deleted_at = now() where id = $1", [trashed]);

  const { rows } = await as(null, "select slug from public.events order by slug");
  assert.deepEqual(rows.map((r) => r.slug), ["pub-event"]);

  // Seeded academy sessions and committees are public; settings and stats readable.
  assert.equal((await as(null, "select * from public.academy_sessions")).rows.length, 12);
  assert.equal((await as(null, "select * from public.committees")).rows.length, 6);
});

test("anonymous visitors cannot write anything or read private tables", async () => {
  await rejects(
    as(null, "insert into public.events (season_id, type, title, slug) values ($1, 'other', 'x', 'x')", [
      await seasonId(),
    ]),
    /row-level security/,
  );
  await rejects(as(null, "insert into public.faqs (question, answer) values ('q', 'a')"), /row-level security/);
  await rejects(
    as(null, "insert into public.contact_messages (name, email, message) values ('a', 'a@b.c', 'hi')"),
    /row-level security/,
  );
  const upd = await as(null, "update public.seasons set name = 'hacked'");
  assert.equal(upd.affectedRows, 0);
  const del = await as(null, "delete from public.academy_sessions");
  assert.equal(del.affectedRows, 0);

  for (const table of ["profiles", "audit_log", "contact_messages"]) {
    assert.equal((await as(null, `select * from public.${table}`)).rows.length, 0, table);
  }
});

test("startups need both published status and the consent flag", async () => {
  const sid = await seasonId();
  await db.query(
    `insert into public.startups (season_id, name, slug, status, show_publicly) values
     ($1, 'No consent', 'no-consent', 'published', false),
     ($1, 'Consented', 'consented', 'published', true),
     ($1, 'Draft', 'draft-startup', 'draft', true)`,
    [sid],
  );
  const { rows } = await as(null, "select slug from public.startups");
  assert.deepEqual(rows.map((r) => r.slug), ["consented"]);
  assert.equal((await as(users.editor, "select * from public.startups")).rows.length, 3);
});

test("event photos are public only with consent and a visible parent event", async () => {
  const pub = await makeEvent(users.editor, { status: "published" });
  const draft = await makeEvent(users.editor, { status: "draft" });
  await as(
    users.editor,
    `insert into public.event_images (event_id, path, alt, show_publicly) values
     ($1, 'a.webp', 'consented photo', true),
     ($1, 'b.webp', 'no consent photo', false),
     ($2, 'c.webp', 'draft event photo', true)`,
    [pub, draft],
  );
  const { rows } = await as(null, "select alt from public.event_images where event_id in ($1, $2)", [pub, draft]);
  assert.deepEqual(rows.map((r) => r.alt), ["consented photo"]);

  await rejects(
    as(users.editor, "insert into public.event_images (event_id, path, alt) values ($1, 'd.webp', '  ')", [pub]),
    /check constraint/,
  );
});

test("editors create and edit, but cannot hard delete or trash others' work", async () => {
  const adminEvent = await makeEvent(users.admin, { title: "Admin's" });
  const ownEvent = await makeEvent(users.editor, { title: "Editor's" });

  await as(users.editor, "update public.events set title = 'Edited' where id = $1", [adminEvent]);
  assert.equal((await db.query("select title from public.events where id = $1", [adminEvent])).rows[0].title, "Edited");

  await rejects(
    as(users.editor, "update public.events set deleted_at = now() where id = $1", [adminEvent]),
    /only delete or restore their own/,
  );
  await as(users.editor, "update public.events set deleted_at = now() where id = $1", [ownEvent]);
  await as(users.editor, "update public.events set deleted_at = null where id = $1", [ownEvent]);

  const hard = await as(users.editor, "delete from public.events where id = $1", [ownEvent]);
  assert.equal(hard.affectedRows, 0, "editor hard delete must be a no-op");

  const adminHard = await as(users.admin, "delete from public.events where id = $1", [ownEvent]);
  assert.equal(adminHard.affectedRows, 1);
});

test("editors cannot manage users, roles, seasons or settings", async () => {
  await rejects(
    as(users.editor, "update public.profiles set role = 'admin' where id = $1", [users.editor]),
    /Only admins can change roles/,
  );
  const other = await as(users.editor, "update public.profiles set role = null where id = $1", [users.editor2]);
  assert.equal(other.affectedRows, 0);
  assert.equal((await as(users.editor, "update public.site_settings set hero_title = 'x'")).affectedRows, 0);
  await rejects(
    as(users.editor, "insert into public.seasons (name, slug) values ('x', 'x')"),
    /row-level security/,
  );
  await rejects(as(users.editor, "select public.set_current_season($1)", [await seasonId()]), /Only admins/);

  // Editors can rename themselves.
  const self = await as(users.editor, "update public.profiles set display_name = 'Ed' where id = $1", [users.editor]);
  assert.equal(self.affectedRows, 1);
});

test("users without a role have no staff access", async () => {
  await rejects(
    as(users.stranger, "insert into public.faqs (question, answer) values ('q', 'a')"),
    /row-level security/,
  );
  const { rows } = await as(users.stranger, "select slug from public.events where status = 'draft'");
  assert.equal(rows.length, 0);
});

test("the last admin cannot be removed; a second admin unlocks demotion", async () => {
  await rejects(
    as(users.admin, "update public.profiles set role = 'editor' where id = $1", [users.admin]),
    /at least one admin/,
  );
  await as(users.admin, "update public.profiles set role = 'admin' where id = $1", [users.editor2]);
  await as(users.admin, "update public.profiles set role = 'editor' where id = $1", [users.editor2]);
  const { rows } = await db.query("select count(*)::int n from public.profiles where role = 'admin'");
  assert.equal(rows[0].n, 1);
});

test("audit log records who did what", async () => {
  await db.query("update public.profiles set display_name = 'Admin Person' where id = $1", [users.admin]);
  const id = await makeEvent(users.admin, { title: "Audited" });
  await as(users.admin, "update public.events set status = 'published' where id = $1", [id]);
  await as(users.admin, "update public.events set deleted_at = now() where id = $1", [id]);

  const { rows } = await as(
    users.editor,
    "select action, actor_name, record_label from public.audit_log where record_id = $1 order by id",
    [id],
  );
  assert.deepEqual(
    rows.map((r) => r.action),
    ["insert", "publish", "trash"],
  );
  assert.ok(rows.every((r) => r.actor_name === "Admin Person" && r.record_label === "Audited"));

  // Nobody can write to the audit log directly.
  await rejects(
    as(users.admin, "insert into public.audit_log (action, table_name) values ('x', 'y')"),
    /row-level security/,
  );
});

test("competition results stay hidden until the season's competition is published", async () => {
  const sid = await seasonId();
  const eventId = await makeEvent(users.admin, { type: "competition_day", status: "published" });
  const { rows } = await db.query(
    "insert into public.startups (season_id, name, slug, status, show_publicly) values ($1, 'Finalist', 'finalist', 'published', true) returning id",
    [sid],
  );
  await as(users.editor, "insert into public.competition_results (event_id, startup_id, placement) values ($1, $2, 1)", [
    eventId,
    rows[0].id,
  ]);
  assert.equal((await as(null, "select * from public.competition_results")).rows.length, 0);
  await as(users.admin, "update public.seasons set competition_published = true where id = $1", [sid]);
  assert.equal((await as(null, "select * from public.competition_results")).rows.length, 1);
  await db.query("update public.seasons set competition_published = false");
});

test("only one season is current at a time", async () => {
  await as(users.admin, "insert into public.seasons (name, slug) values ('2027/28', '2027-28')");
  const next = (await db.query("select id from public.seasons where slug = '2027-28'")).rows[0].id;
  await as(users.admin, "select public.set_current_season($1)", [next]);
  const { rows } = await db.query("select slug from public.seasons where is_current");
  assert.deepEqual(rows.map((r) => r.slug), ["2027-28"]);
  const original = (await db.query("select id from public.seasons where slug = '2026-27'")).rows[0].id;
  await as(users.admin, "select public.set_current_season($1)", [original]);
});

test("trash is purged after 30 days and only by the system", async () => {
  const id = await makeEvent(users.admin, { title: "Old trash" });
  await db.query("update public.events set deleted_at = now() - interval '31 days' where id = $1", [id]);
  await rejects(as(users.admin, "select public.purge_trash()"), /permission denied/);
  await db.query("select public.purge_trash()");
  assert.equal((await db.query("select * from public.events where id = $1", [id])).rows.length, 0);
});

test("storage: staff upload to media, visitors cannot", async () => {
  await as(users.editor, "insert into storage.objects (bucket_id, name, owner) values ('media', 'x.webp', $1)", [
    users.editor,
  ]);
  await rejects(
    as(null, "insert into storage.objects (bucket_id, name) values ('media', 'y.webp')"),
    /row-level security/,
  );
  await rejects(
    as(users.stranger, "insert into storage.objects (bucket_id, name) values ('media', 'z.webp')"),
    /row-level security/,
  );
});

test("phase 2: drafts of news, sponsors and FAQ stay private", async () => {
  const sid = await seasonId();
  await as(users.editor, "insert into public.announcements (title, slug, status) values ('Draft news', 'draft-news', 'draft'), ('Live news', 'live-news', 'published')");
  await as(users.editor, "insert into public.sponsors (season_id, name, status) values ($1, 'Draft sponsor', 'draft'), ($1, 'Live sponsor', 'published')", [sid]);
  await as(users.editor, "insert into public.faqs (question, answer, status) values ('Draft q', 'a', 'draft'), ('Live q', 'a', 'published')");
  assert.deepEqual((await as(null, "select slug from public.announcements")).rows.map((r) => r.slug), ["live-news"]);
  assert.deepEqual((await as(null, "select name from public.sponsors")).rows.map((r) => r.name), ["Live sponsor"]);
  assert.deepEqual((await as(null, "select question from public.faqs")).rows.map((r) => r.question), ["Live q"]);
});

test("phase 2: startup photos follow the startup's consent", async () => {
  const sid = await seasonId();
  const { rows } = await db.query(
    `insert into public.startups (season_id, name, slug, status, show_publicly) values
     ($1, 'Photo hidden', 'photo-hidden', 'published', false),
     ($1, 'Photo shown', 'photo-shown', 'published', true) returning id, slug`,
    [sid],
  );
  for (const r of rows) {
    await as(users.editor, "insert into public.startup_images (startup_id, path, alt) values ($1, 'startups/x.webp', $2)", [r.id, r.slug]);
  }
  const visible = await as(null, "select alt from public.startup_images where alt in ('photo-hidden', 'photo-shown')");
  assert.deepEqual(visible.rows.map((r) => r.alt), ["photo-shown"]);
});

test("phase 2: contact messages are write-only for the public and private to staff", async () => {
  await db.query("insert into public.contact_messages (name, email, message) values ('Visitor', 'v@example.com', 'Hello there')");
  assert.equal((await as(null, "select * from public.contact_messages")).rows.length, 0);
  assert.equal((await as(users.stranger, "select * from public.contact_messages")).rows.length, 0);
  assert.equal((await as(users.editor, "select * from public.contact_messages")).rows.length, 1);
  const del = await as(users.editor, "delete from public.contact_messages");
  assert.equal(del.affectedRows, 0, "only admins delete messages");
});

async function makeSeeker({ status = "pending", contact_method = "relay", contact_value = null } = {}) {
  const sid = await seasonId();
  const { rows: p } = await db.query(
    "insert into public.participants (season_id, name, email, consent) values ($1, 'Mona', 'mona@example.com', true) returning id",
    [sid],
  );
  const { rows } = await db.query(
    `insert into public.team_seekers (season_id, participant_id, kind, display_name, looking_for, contact_method, contact_value, status)
     values ($1, $2, 'looking_for_team', 'Mona', 'A team working on water', $3, $4, $5) returning id`,
    [sid, p[0].id, contact_method, contact_value, status],
  );
  return rows[0].id;
}

test("phase 3: only approved board posts are public; registrations and messages stay private", async () => {
  const pending = await makeSeeker();
  const approved = await makeSeeker({ status: "approved" });
  await db.query("insert into public.seeker_messages (seeker_id, sender_name, sender_email, message) values ($1, 'A', 'a@b.co', 'hi')", [approved]);
  await db.query("insert into public.seeker_tokens (seeker_id, token_hash) values ($1, 'hash-1')", [approved]);

  const visible = (await as(null, "select id from public.team_seekers")).rows.map((r) => r.id);
  assert.ok(visible.includes(approved));
  assert.ok(!visible.includes(pending));
  for (const table of ["participants", "seeker_messages"]) {
    assert.equal((await as(null, `select * from public.${table}`)).rows.length, 0, table);
    assert.equal((await as(users.stranger, `select * from public.${table}`)).rows.length, 0, table);
  }
  // Tokens: not even staff can read them through the API.
  assert.equal((await as(users.admin, "select * from public.seeker_tokens")).rows.length, 0);
  assert.ok((await as(users.editor, "select * from public.participants")).rows.length >= 2);
});

test("phase 3: visitors cannot post or self-approve; staff moderation is audited", async () => {
  const sid = await seasonId();
  await rejects(
    as(null, "insert into public.participants (season_id, name, email, consent) values ($1, 'x', 'x@y.co', true)", [sid]),
    /row-level security/,
  );
  const id = await makeSeeker();
  const upd = await as(null, "update public.team_seekers set status = 'approved' where id = $1", [id]);
  assert.equal(upd.affectedRows, 0);

  await as(users.editor, "update public.team_seekers set status = 'approved' where id = $1", [id]);
  const { rows } = await db.query("select action from public.audit_log where record_id = $1 order by id desc limit 1", [id]);
  assert.equal(rows[0].action, "approve");
});

test("phase 3: consent is required and contact details can't be emails or phone numbers", async () => {
  const sid = await seasonId();
  await rejects(
    db.query("insert into public.participants (season_id, name, email, consent) values ($1, 'x', 'x@y.co', false)", [sid]),
    /check constraint/,
  );
  await rejects(makeSeeker({ contact_method: "instagram", contact_value: "me@gmail.com" }), /check constraint/);
  await rejects(makeSeeker({ contact_method: "linkedin", contact_value: "call 01012345678" }), /check constraint/);
  await rejects(makeSeeker({ contact_method: "relay", contact_value: "anything" }), /check constraint/);
  await makeSeeker({ contact_method: "instagram", contact_value: "sara.ahmed" });
  await makeSeeker({ contact_method: "linkedin", contact_value: "https://www.linkedin.com/in/sara-ahmed" });
});
