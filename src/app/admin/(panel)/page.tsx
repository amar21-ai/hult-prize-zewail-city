import Link from "next/link";
import { Plus } from "@/components/icons";
import { Notice } from "@/components/admin/form-controls";
import { ButtonLink } from "@/components/ui/button";
import { TRASHABLE } from "@/lib/admin/resources";
import { requireStaff } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const t = getDictionary();

export const metadata = { title: t.admin.dashboard };

const DRAFT_TABLES = [
  "events",
  "academy_sessions",
  "startups",
  "announcements",
  "sponsors",
  "faqs",
  "people",
  "board_members",
  "committees",
  "pages",
] as const;

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const profile = await requireStaff();
  const { error } = await searchParams;
  const supabase = await createSupabaseServerClient();

  const { data: season } = await supabase.from("seasons").select("id, name, slug").eq("is_current", true).maybeSingle();

  const countOf = async (table: string, filter: (q: ReturnType<typeof base>) => ReturnType<typeof base>) => {
    const { count } = await filter(base(table));
    return count ?? 0;
  };
  function base(table: string) {
    return supabase.from(table).select("id", { count: "exact", head: true }).is("deleted_at", null);
  }

  const [publishedEvents, people, boardMembers, drafts, recent, trashCount, pendingPosts] = await Promise.all([
    season ? countOf("events", (q) => q.eq("season_id", season.id).eq("status", "published")) : 0,
    countOf("people", (q) => q.eq("status", "published")),
    season ? countOf("board_members", (q) => q.eq("season_id", season.id)) : 0,
    Promise.all(
      DRAFT_TABLES.map(async (table) => {
        const meta = TRASHABLE[table];
        const { data } = await supabase
          .from(table)
          .select(`id, ${meta.titleField}, updated_at`)
          .eq("status", "draft")
          .is("deleted_at", null)
          .order("updated_at", { ascending: false })
          .limit(10);
        return ((data ?? []) as unknown as Record<string, string>[]).map((r) => ({
          id: r.id,
          title: r[meta.titleField] ?? "Untitled",
          type: meta.label,
          updatedAt: r.updated_at,
          href: meta.editPath(r.id),
        }));
      }),
    ).then((lists) => lists.flat().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))),
    supabase.from("audit_log").select("id, actor_name, action, table_name, record_label, created_at").order("id", { ascending: false }).limit(8),
    Promise.all(
      Object.keys(TRASHABLE).map(async (table) => {
        const { count } = await supabase.from(table).select("id", { count: "exact", head: true }).not("deleted_at", "is", null);
        return count ?? 0;
      }),
    ).then((c) => c.reduce((a, b) => a + b, 0)),
    season ? countOf("team_seekers", (q) => q.eq("season_id", season.id).eq("status", "pending")) : 0,
  ]);

  const stats = [
    { label: "Published events this season", value: publishedEvents, href: "/admin/events" },
    { label: "Drafts waiting", value: drafts.length, href: "#drafts" },
    { label: "Board posts to review", value: pendingPosts, href: "/admin/find-a-team" },
    { label: "People in the directory", value: people, href: "/admin/people" },
    { label: "Board members this season", value: boardMembers, href: "/admin/team" },
  ];

  return (
    <div className="space-y-8">
      {error === "admins-only" && <Notice tone="warn">That page is for admins only.</Notice>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-indigo sm:text-4xl">
            {t.admin.welcome}, {profile.display_name ?? profile.email}
          </h1>
          {season && <p className="mt-1 text-ink/70">Current season: {season.name}</p>}
        </div>
      </div>

      <section aria-label="Quick add" className="flex flex-wrap gap-3">
        <ButtonLink href="/admin/events/new">
          <Plus /> Add event
        </ButtonLink>
        <ButtonLink href="/admin/news/new" variant="secondary">
          <Plus /> Post news
        </ButtonLink>
        <ButtonLink href="/admin/people/new" variant="secondary">
          <Plus /> Add person
        </ButtonLink>
        <ButtonLink href="/admin/team/new" variant="secondary">
          <Plus /> Add board member
        </ButtonLink>
        {season && (
          <ButtonLink href={`/admin/seasons/${season.id}`} variant="secondary">
            Update season numbers
          </ButtonLink>
        )}
      </section>

      <section aria-label="Overview" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="rounded-2xl border-2 border-ink bg-white p-4 hover:bg-lavender">
            <span className="block font-display text-4xl font-extrabold text-indigo">{s.value}</span>
            <span className="mt-1 block text-sm font-semibold text-ink/75">{s.label}</span>
          </Link>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section id="drafts" className="rounded-2xl border-2 border-ink bg-white p-5">
          <h2 className="mb-3 text-xl font-extrabold text-indigo">Drafts waiting</h2>
          {drafts.length === 0 ? (
            <p className="text-ink/70">No drafts. Everything is published.</p>
          ) : (
            <ul className="divide-y-2 divide-lavender">
              {drafts.slice(0, 10).map((d) => (
                <li key={d.href}>
                  <Link href={d.href} className="flex min-h-11 flex-col justify-center py-2 hover:underline">
                    <span className="font-semibold">{d.title}</span>
                    <span className="text-sm text-ink/70">
                      {d.type} · edited {formatDateTime(d.updatedAt)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border-2 border-ink bg-white p-5">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-xl font-extrabold text-indigo">Recent edits</h2>
            <Link href="/admin/audit" className="text-sm font-semibold underline underline-offset-4">
              Full audit log
            </Link>
          </div>
          {(recent.data ?? []).length === 0 ? (
            <p className="text-ink/70">No changes yet.</p>
          ) : (
            <ul className="divide-y-2 divide-lavender">
              {(recent.data ?? []).map((e) => (
                <li key={e.id} className="py-2 text-sm">
                  <strong>{e.actor_name ?? "System"}</strong> {e.action} {e.table_name.replaceAll("_", " ")}
                  {e.record_label ? ` “${e.record_label}”` : ""}
                  <span className="block text-ink/70">{formatDateTime(e.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {trashCount > 0 && (
        <p className="text-sm text-ink/70">
          {trashCount} {trashCount === 1 ? "item is" : "items are"} in the{" "}
          <Link href="/admin/trash" className="font-semibold underline underline-offset-4">
            Trash
          </Link>
          .
        </p>
      )}
    </div>
  );
}
