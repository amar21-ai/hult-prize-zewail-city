import Link from "next/link";
import { Plus } from "@/components/icons";
import { Notice, PageHeader, Panel, StatusPill } from "@/components/admin/form-controls";
import { SeasonFilter } from "@/components/admin/season-filter";
import { ButtonLink } from "@/components/ui/button";
import { resolveSeason } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PublishToggle, ResultsEditor } from "./competition-ui";

export const metadata = { title: "Competition" };

export default async function CompetitionAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ season?: string; event?: string }>;
}) {
  const { season: seasonSlug, event: eventParam } = await searchParams;
  const profile = await requireStaff();
  const { seasons, season } = await resolveSeason(seasonSlug);
  if (!season) return <PageHeader title="Competition" intro="Create a season first." />;
  const supabase = await createSupabaseServerClient();

  const [{ data: events }, { data: startups }] = await Promise.all([
    supabase
      .from("events")
      .select("id, title, date, status")
      .eq("season_id", season.id)
      .eq("type", "competition_day")
      .is("deleted_at", null)
      .order("date", { ascending: false }),
    supabase.from("startups").select("id, name, status, show_publicly").eq("season_id", season.id).is("deleted_at", null).order("name"),
  ]);
  const event = (events ?? []).find((e) => e.id === eventParam) ?? events?.[0] ?? null;

  const [{ data: results }, { data: judges }] = event
    ? await Promise.all([
        supabase.from("competition_results").select("*").eq("event_id", event.id).order("placement", { nullsFirst: false }),
        supabase.from("event_people").select("person:people(name)").eq("event_id", event.id).eq("role", "judge"),
      ])
    : [{ data: [] }, { data: [] }];

  const hiddenStartups = (startups ?? []).filter((s) => s.status !== "published" || !s.show_publicly);

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="Competition"
        intro="The campus competition for each season: the competition-day event, finalists, results and judges. The public section stays hidden until you switch it on."
      />
      <SeasonFilter seasons={seasons} value={season.slug} />

      <Panel title="Public visibility">
        {profile.role === "admin" ? (
          <PublishToggle seasonId={season.id} published={season.competition_published} />
        ) : (
          <p>
            The Competition section is <strong>{season.competition_published ? "public" : "hidden"}</strong>. Only admins can change this.
          </p>
        )}
      </Panel>

      <Panel title="Competition-day event">
        {!events?.length ? (
          <div className="space-y-3">
            <p>No competition-day event in this season yet. Create one with the type “Competition day”: it holds the date, place, photos and judges.</p>
            <ButtonLink href={`/admin/events/new?season=${season.slug}`}>
              <Plus /> Add competition-day event
            </ButtonLink>
          </div>
        ) : (
          <div className="space-y-3">
            {events.length > 1 && (
              <ul className="flex flex-wrap gap-2">
                {events.map((e) => (
                  <li key={e.id}>
                    <Link
                      href={`/admin/competition?season=${season.slug}&event=${e.id}`}
                      className={`inline-flex min-h-11 items-center rounded-lg px-3 font-semibold ${e.id === event?.id ? "bg-indigo text-white" : "bg-lavender"}`}
                    >
                      {e.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {event && (
              <p className="flex flex-wrap items-center gap-2">
                <Link href={`/admin/events/${event.id}`} className="text-lg font-bold underline underline-offset-4">
                  {event.title}
                </Link>
                <StatusPill status={event.status} />
                {event.date && <span className="text-ink/70">{formatDate(event.date)}</span>}
              </p>
            )}
            <p className="text-sm text-ink/70">
              Judges: {judges?.length ? judges.map((j) => (j.person as unknown as { name: string } | null)?.name).filter(Boolean).join(", ") : "none yet"}. Add judges on the
              event itself, with the role “Judge”.
            </p>
          </div>
        )}
      </Panel>

      {event && (
        <Panel title="Finalists and results">
          {hiddenStartups.length > 0 && (
            <Notice tone="warn">
              {hiddenStartups.length} {hiddenStartups.length === 1 ? "startup is" : "startups are"} not public yet (draft or no consent). They won&apos;t
              appear in public results until they are.
            </Notice>
          )}
          {!startups?.length ? (
            <p>
              Add this season&apos;s startups first in{" "}
              <Link href="/admin/startups" className="font-semibold underline">
                Startups
              </Link>
              .
            </p>
          ) : (
            <ResultsEditor
              // Remount after a save so new rows pick up their database ids.
              key={(results ?? []).map((r) => `${r.id}:${r.updated_at}`).join(",")}
              eventId={event.id}
              startups={(startups ?? []).map((s) => ({ value: s.id, label: s.name }))}
              initial={(results ?? []).map((r) => ({
                id: r.id,
                startup_id: r.startup_id,
                placement: r.placement === null ? "" : String(r.placement),
                award: r.award ?? "",
                judges_note: r.judges_note ?? "",
              }))}
            />
          )}
        </Panel>
      )}
    </div>
  );
}
