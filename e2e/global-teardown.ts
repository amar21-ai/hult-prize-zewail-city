import { E2E, service } from "./env";

const TOUCHED_TABLES = [
  "events",
  "event_images",
  "event_people",
  "people",
  "profiles",
  "startups",
  "startup_images",
  "competition_results",
  "announcements",
  "sponsors",
  "faqs",
  "seasons",
  "team_seekers",
  "board_members",
  "committees",
];

/** Remove everything the tests created: events, photos, people, accounts, audit rows. */
export async function cleanup() {
  const db = service();
  const runStart = process.env.E2E_RUN_START;

  const { data: users } = await db.auth.admin.listUsers({ perPage: 200 });
  const testUsers = (users?.users ?? []).filter((u) => u.email?.endsWith("@hult-zc.test"));
  const testUserIds = testUsers.map((u) => u.id);

  const { data: events } = await db.from("events").select("id").like("title", `${E2E.prefix}%`);
  for (const e of events ?? []) {
    const { data: files } = await db.storage.from("media").list(`events/${e.id}`);
    if (files?.length) await db.storage.from("media").remove(files.map((f) => `events/${e.id}/${f.name}`));
  }
  if (events?.length) await db.from("events").delete().in("id", events.map((e) => e.id));
  await db.from("people").delete().like("name", `${E2E.prefix}%`);

  const { data: startups } = await db.from("startups").select("id").like("name", `${E2E.prefix}%`);
  for (const s of startups ?? []) {
    const { data: imgs } = await db.from("startup_images").select("path").eq("startup_id", s.id);
    if (imgs?.length) await db.storage.from("media").remove(imgs.map((i) => i.path));
  }
  if (startups?.length) await db.from("startups").delete().in("id", startups.map((s) => s.id));
  const { data: members } = await db.from("board_members").select("photo_path").like("name", `${E2E.prefix}%`);
  const photos = (members ?? []).map((m) => m.photo_path).filter(Boolean) as string[];
  if (photos.length) await db.storage.from("media").remove(photos);
  await db.from("board_members").delete().like("name", `${E2E.prefix}%`);
  await db.from("committees").delete().like("name", `${E2E.prefix}%`);
  await db.from("announcements").delete().like("title", `${E2E.prefix}%`);
  await db.from("sponsors").delete().like("name", `${E2E.prefix}%`);
  await db.from("faqs").delete().like("question", `${E2E.prefix}%`);
  await db.from("contact_messages").delete().like("email", "%@hult-zc.test");
  await db.from("participants").delete().like("email", "%@hult-zc.test"); // cascades to posts and messages
  if (process.env.E2E_BOARD_WAS !== undefined) {
    await db.from("seasons").update({ team_board_open: process.env.E2E_BOARD_WAS === "true" }).eq("is_current", true);
  }

  // The competition toggle is restored to what it was before the run.
  if (process.env.E2E_COMPETITION_WAS !== undefined) {
    await db.from("seasons").update({ competition_published: process.env.E2E_COMPETITION_WAS === "true" }).eq("is_current", true);
  }

  // Audit rows go before the accounts: deleting a user nulls actor_id.
  if (testUserIds.length) await db.from("audit_log").delete().in("actor_id", testUserIds);
  for (const u of testUsers) await db.auth.admin.deleteUser(u.id);

  // Rows the cleanup itself produced (cascades run without a signed-in user).
  if (runStart) {
    await db.from("audit_log").delete().is("actor_id", null).gte("created_at", runStart).in("table_name", TOUCHED_TABLES);
  }
  await db.from("audit_log").delete().like("record_label", `${E2E.prefix}%`);
  await db.from("audit_log").delete().like("record_label", "%hult-zc.test%");
}

export default cleanup;
