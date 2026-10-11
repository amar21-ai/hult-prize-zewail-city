import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus } from "@/components/icons";
import { PageHeader, StatusPill } from "@/components/admin/form-controls";
import { RowActions } from "@/components/admin/row-actions";
import { SeasonFilter } from "@/components/admin/season-filter";
import { ButtonLink } from "@/components/ui/button";
import { getResource } from "@/lib/admin/resources";
import { resolveSeason } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Row = Record<string, unknown> & { id: string; status?: "draft" | "published"; created_by: string | null };

export async function generateMetadata({ params }: { params: Promise<{ resource: string }> }) {
  const r = getResource((await params).resource);
  return { title: r?.plural ?? "Not found" };
}

export default async function ResourceListPage({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string }>;
  searchParams: Promise<{ season?: string }>;
}) {
  const [{ resource: key }, { season: seasonSlug }] = await Promise.all([params, searchParams]);
  const resource = getResource(key);
  if (!resource) notFound();
  const profile = await requireStaff();
  const supabase = await createSupabaseServerClient();
  const { seasons, season } = resource.seasonScoped ? await resolveSeason(seasonSlug) : { seasons: [], season: null };

  let query = supabase.from(resource.table).select("*").is("deleted_at", null);
  if (season) query = query.eq("season_id", season.id);
  for (const o of resource.order) query = query.order(o.column, { ascending: o.ascending });
  const { data } = await query;
  const rows = (data ?? []) as Row[];

  // Board members: show committee names instead of ids.
  let committeeNames: Record<string, string> = {};
  if (resource.table === "board_members" && season) {
    const { data: c } = await supabase.from("committees").select("id, name").eq("season_id", season.id);
    committeeNames = Object.fromEntries((c ?? []).map((r) => [r.id, r.name]));
  }

  const newHref = `/admin/${key}/new${season ? `?season=${season.slug}` : ""}`;

  return (
    <>
      <PageHeader
        title={resource.plural}
        intro={resource.intro}
        actions={
          <ButtonLink href={newHref}>
            <Plus /> Add {resource.singular.toLowerCase()}
          </ButtonLink>
        }
      />
      {resource.seasonScoped && (
        <div className="mb-4">
          <SeasonFilter seasons={seasons} value={season?.slug} />
        </div>
      )}

      {rows.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-ink/40 bg-white p-10 text-center">
          <p className="text-lg font-semibold">Nothing here yet.</p>
          <p className="mt-1 text-ink/70">Add the first {resource.singular.toLowerCase()} to get started.</p>
        </div>
      ) : (
        <ul className="divide-y-2 divide-lavender overflow-hidden rounded-2xl border-2 border-ink bg-white">
          {rows.map((row) => {
            let subtitle = resource.subtitleField ? (row[resource.subtitleField] as string | null) : null;
            if (resource.key === "academy") subtitle = `${row.track === "open" ? "Open" : "Team"} track · Session ${row.number}`;
            if (resource.key === "team") {
              subtitle = [row.role_title, row.committee_id ? committeeNames[row.committee_id as string] : null]
                .filter(Boolean)
                .join(" · ");
            }
            return (
              <li key={row.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
                <Link href={`/admin/${key}/${row.id}`} className="min-w-0 flex-1 rounded-lg hover:underline">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-bold">{String(row[resource.titleField] ?? "Untitled")}</span>
                    <StatusPill status={row.status} />
                    {resource.key === "startups" && !row.show_publicly && (
                      <span className="rounded-md border-2 border-magenta px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-magenta">
                        No consent yet: hidden
                      </span>
                    )}
                  </span>
                  {subtitle && <span className="mt-0.5 block text-sm text-ink/70">{subtitle}</span>}
                </Link>
                <RowActions
                  table={resource.table}
                  id={row.id}
                  status={resource.hasStatus ? row.status : null}
                  editBase={`/admin/${key}`}
                  duplicable={resource.duplicable}
                  canTrash={profile.role === "admin" || row.created_by === profile.id}
                />
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
