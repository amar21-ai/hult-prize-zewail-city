import Link from "next/link";
import { PageHeader } from "@/components/admin/form-controls";
import { requireStaff } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata = { title: "Audit log" };

const PAGE_SIZE = 50;

const TABLE_LABELS: Record<string, string> = {
  events: "event",
  event_images: "event photo",
  event_people: "event speaker",
  people: "person",
  academy_sessions: "academy session",
  committees: "committee",
  board_members: "board member",
  pages: "page",
  seasons: "season",
  season_stats: "season numbers",
  site_settings: "site settings",
  profiles: "user",
  startups: "startup",
  startup_images: "startup photo",
  competition_results: "competition result",
  sponsors: "sponsor",
  announcements: "announcement",
  faqs: "FAQ",
  team_seekers: "board post",
};

const ACTION_LABELS: Record<string, string> = {
  insert: "created",
  update: "edited",
  delete: "permanently deleted",
  trash: "moved to trash",
  restore: "restored",
  publish: "published",
  unpublish: "unpublished",
  invite: "invited",
  role: "changed the role of",
  remove: "removed",
  approve: "approved",
  reject: "rejected",
};

type Entry = {
  id: number;
  actor_name: string | null;
  action: string;
  table_name: string;
  record_label: string | null;
  changed_fields: string[] | null;
  created_at: string;
};

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireStaff();
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const supabase = await createSupabaseServerClient();
  const { data, count } = await supabase
    .from("audit_log")
    .select("*", { count: "exact" })
    .order("id", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const entries = (data ?? []) as Entry[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <>
      <PageHeader title="Audit log" intro="Every change on the site: who did it, what changed, and when." />
      {entries.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed border-ink/40 bg-white p-10 text-center font-semibold">No changes yet.</p>
      ) : (
        <ol className="divide-y-2 divide-lavender overflow-hidden rounded-2xl border-2 border-ink bg-white">
          {entries.map((e) => (
            <li key={e.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-baseline sm:gap-4">
              <time dateTime={e.created_at} className="shrink-0 text-sm text-ink/70 sm:w-52">
                {formatDateTime(e.created_at)}
              </time>
              <p className="min-w-0">
                <strong>{e.actor_name ?? "System"}</strong> {ACTION_LABELS[e.action] ?? e.action} {TABLE_LABELS[e.table_name] ?? e.table_name}{" "}
                {e.record_label && <span className="font-semibold">“{e.record_label}”</span>}
                {e.action === "update" && e.changed_fields?.length ? (
                  <span className="block text-sm text-ink/70">Changed: {e.changed_fields.join(", ").replaceAll("_", " ")}</span>
                ) : null}
              </p>
            </li>
          ))}
        </ol>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-4 flex items-center justify-between">
          {page > 1 ? (
            <Link className="btn bg-white text-ink" href={`/admin/audit?page=${page - 1}`}>
              Newer
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-ink/70">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link className="btn bg-white text-ink" href={`/admin/audit?page=${page + 1}`}>
              Older
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
