import { E2E, service } from "./env";

const TOUCHED_TABLES = ["events", "event_images", "event_people", "people", "profiles"];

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
