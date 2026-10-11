import { cleanup } from "./global-teardown";
import { E2E, service } from "./env";

export default async function globalSetup() {
  process.env.E2E_RUN_START = new Date().toISOString();
  await cleanup(); // leftovers from an interrupted run
  const db = service();
  const { data: season } = await db.from("seasons").select("competition_published, team_board_open").eq("is_current", true).single();
  process.env.E2E_COMPETITION_WAS = String(season?.competition_published ?? false);
  process.env.E2E_BOARD_WAS = String(season?.team_board_open ?? true);
  for (const [role, u] of [
    ["admin", E2E.admin],
    ["editor", E2E.editor],
  ] as const) {
    const { data, error } = await db.auth.admin.createUser({
      email: u.email,
      password: u.password,
      email_confirm: true,
      user_metadata: { display_name: u.name },
    });
    if (error) throw error;
    const { error: roleError } = await db.from("profiles").update({ role, display_name: u.name }).eq("id", data.user.id);
    if (roleError) throw roleError;
  }
}
