import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createZip, toCsv } from "@/lib/zip";

// Phase 2 tables are included when they exist so the backup grows with the site.
const TABLES = [
  "seasons",
  "season_stats",
  "events",
  "event_images",
  "event_people",
  "people",
  "academy_sessions",
  "committees",
  "board_members",
  "pages",
  "site_settings",
  "startups",
  "startup_images",
  "competition_results",
  "sponsors",
  "announcements",
  "faqs",
  "contact_messages",
  "participants",
  "team_seekers",
  "seeker_messages",
  "profiles",
  "audit_log",
];

export const dynamic = "force-dynamic";

export async function GET() {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const backup: Record<string, Record<string, unknown>[]> = {};

  for (const table of TABLES) {
    const rows: Record<string, unknown>[] = [];
    // Page through in 1000-row chunks (the API's default cap).
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from(table).select("*").range(from, from + 999);
      if (error || !data) break;
      rows.push(...data);
      if (data.length < 1000) break;
    }
    backup[table] = rows;
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const zip = createZip([
    { name: `hult-zc-backup-${stamp}/all.json`, content: JSON.stringify({ exported_at: new Date().toISOString(), tables: backup }, null, 2) },
    ...Object.entries(backup).map(([table, rows]) => ({ name: `hult-zc-backup-${stamp}/csv/${table}.csv`, content: toCsv(rows) })),
  ]);

  return new Response(new Blob([zip.buffer as ArrayBuffer]), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="hult-zc-backup-${stamp}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
