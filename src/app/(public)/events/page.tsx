import type { Metadata } from "next";
import { EmptyState } from "@/components/site/empty-state";
import { EventCard } from "@/components/site/event-card";
import { SectionHeading } from "@/components/site/section-heading";
import { getCurrentSeason, getEvents, getSeasons } from "@/lib/data/public";
import { getDictionary } from "@/lib/i18n";
import { eventTypeLabel } from "@/lib/labels";
import { EVENT_TYPES } from "@/lib/types";
import { EventsBrowser } from "./events-browser";

const t = getDictionary();

export const revalidate = 3600;
export const metadata: Metadata = { title: t.events.title, description: t.events.intro };

const TILTS = [0, -1, 1.2, 0, -0.8, 0.6];

export default async function EventsPage() {
  const [events, seasons, current] = await Promise.all([getEvents(), getSeasons(), getCurrentSeason()]);
  const seasonById = Object.fromEntries(seasons.map((s) => [s.id, s]));
  const presentTypes = EVENT_TYPES.filter((type) => events.some((e) => e.type === type));
  const seasonsWithEvents = seasons.filter((s) => events.some((e) => e.season_id === s.id));
  // Default to the current season if it has events, else show everything.
  const defaultSeason = current && events.some((e) => e.season_id === current.id) ? current.slug : "all";

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
      <SectionHeading as="h1">{t.events.title}</SectionHeading>
      <p className="mt-4 mb-10 max-w-2xl text-xl">{t.events.intro}</p>

      {events.length === 0 ? (
        <EmptyState title={t.events.empty} body={t.home.comingBody} />
      ) : (
        <EventsBrowser
          defaultSeason={defaultSeason}
          labels={{ type: t.events.filterType, season: t.events.filterSeason, all: t.events.all, emptyFiltered: t.events.emptyFiltered }}
          types={presentTypes.map((type) => ({ value: type, label: eventTypeLabel(type) }))}
          seasons={seasonsWithEvents.map((s) => ({ value: s.slug, label: s.name }))}
          items={events.map((e, i) => ({
            id: e.id,
            type: e.type,
            season: seasonById[e.season_id]?.slug ?? "",
            node: <EventCard event={e} size={i % 3 === 1 ? "tall" : "compact"} tilt={TILTS[i % TILTS.length]} headingLevel="h2" />,
            featureNode: <EventCard event={e} size="feature" priority headingLevel="h2" />,
          }))}
        />
      )}
    </div>
  );
}
