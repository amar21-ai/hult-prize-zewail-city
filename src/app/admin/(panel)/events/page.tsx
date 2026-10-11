import Link from "next/link";
import { Plus } from "@/components/icons";
import { PageHeader, StatusPill } from "@/components/admin/form-controls";
import { RowActions } from "@/components/admin/row-actions";
import { SeasonFilter } from "@/components/admin/season-filter";
import { ButtonLink } from "@/components/ui/button";
import { resolveSeason } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { eventTypeLabel } from "@/lib/labels";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { EventRow } from "@/lib/types";

export const metadata = { title: "Events" };

export default async function EventsAdminPage({ searchParams }: { searchParams: Promise<{ season?: string }> }) {
  const { season: seasonSlug } = await searchParams;
  const profile = await requireStaff();
  const { seasons, season } = await resolveSeason(seasonSlug);
  const supabase = await createSupabaseServerClient();
  const { data } = season
    ? await supabase
        .from("events")
        .select("*, images:event_images!event_images_event_id_fkey(count)")
        .eq("season_id", season.id)
        .is("deleted_at", null)
        .order("date", { ascending: false, nullsFirst: true })
    : { data: [] };
  const events = (data ?? []) as (EventRow & { images: { count: number }[] })[];

  return (
    <>
      <PageHeader
        title="Events"
        intro="Every session, clinic and competition day. Drafts are only visible here."
        actions={
          <ButtonLink href={`/admin/events/new${season ? `?season=${season.slug}` : ""}`}>
            <Plus /> Add event
          </ButtonLink>
        }
      />
      <div className="mb-4">
        <SeasonFilter seasons={seasons} value={season?.slug} />
      </div>
      {events.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-ink/40 bg-white p-10 text-center">
          <p className="text-lg font-semibold">No events in this season yet.</p>
          <p className="mt-1 text-ink/70">Add the first one. It takes about three minutes.</p>
        </div>
      ) : (
        <ul className="divide-y-2 divide-lavender overflow-hidden rounded-2xl border-2 border-ink bg-white">
          {events.map((e) => (
            <li key={e.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
              <Link href={`/admin/events/${e.id}`} className="min-w-0 flex-1 hover:underline">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-lg font-bold">{e.title}</span>
                  <StatusPill status={e.status} />
                </span>
                <span className="mt-0.5 block text-sm text-ink/70">
                  {[eventTypeLabel(e.type), formatDate(e.date), `${e.images[0]?.count ?? 0} photos`]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </Link>
              <RowActions
                table="events"
                id={e.id}
                status={e.status}
                editBase="/admin/events"
                duplicable
                canTrash={profile.role === "admin" || e.created_by === profile.id}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
