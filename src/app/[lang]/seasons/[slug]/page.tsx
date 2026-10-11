import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "@/components/icons";
import { EventCard } from "@/components/site/event-card";
import { TeamGroups } from "@/components/site/team-groups";
import { Stamp } from "@/components/ui/stamp";
import { computeImpact, getEvents, getSeasonBySlug, getSeasonStats, getSeasons, getTeam } from "@/lib/data/public";
import { formatNumber } from "@/lib/format";
import { getDictionary, localePath, langFrom } from "@/lib/i18n";


export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getSeasons()).map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const t = getDictionary(await langFrom(params));
  const season = await getSeasonBySlug((await params).slug);
  return season ? { title: `${t.season.label} ${season.name}` } : {};
}

export default async function SeasonArchivePage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const lang = await langFrom(params);
  const t = getDictionary(lang);
  const season = await getSeasonBySlug((await params).slug);
  if (!season) notFound();
  const [events, stats, team] = await Promise.all([getEvents({ seasonId: season.id }), getSeasonStats(season.id), getTeam(season.id)]);
  const impact = computeImpact(events, stats);
  const numbers = [
    { value: impact.eventsHeld, label: t.home.eventsHeld },
    { value: impact.totalAttendees, label: t.home.attendees },
    { value: impact.schools ?? 0, label: t.home.schools },
    ...impact.funnel.map((f) => ({ value: f.value, label: t.home.funnel[f.key as keyof typeof t.home.funnel] })),
  ].filter((n) => n.value > 0);
  const hasTeam = team.some((g) => g.members.length > 0);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
      <Link href={localePath(lang, "/seasons")} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-indigo hover:text-magenta">
        <ArrowLeft size={20} /> {t.seasons.title}
      </Link>
      <div className="mt-4">
        <Stamp tone={season.is_current ? "magenta" : "indigo"}>{season.is_current ? t.seasons.current : t.season.label}</Stamp>
      </div>
      <h1 className="mt-4 font-display text-[clamp(4rem,16vw,12rem)] leading-[0.85] font-extrabold text-indigo">{season.name}</h1>

      {numbers.length > 0 && (
        <dl className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
          {numbers.map((n, i) => (
            <div key={n.label} className={`sticker p-4 ${i === 0 ? "bg-magenta text-white" : "bg-white"}`}>
              <dd className={`font-display text-5xl font-extrabold tabular-nums ${i === 0 ? "" : "text-indigo"}`}>{formatNumber(n.value, lang)}</dd>
              <dt className="mt-1 font-semibold">{n.label}</dt>
            </div>
          ))}
        </dl>
      )}

      {events.length > 0 && (
        <section className="mt-20">
          <h2 className="text-4xl font-extrabold text-indigo sm:text-5xl">{t.seasons.eventsTitle}</h2>
          <ul className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((e, i) => (
              <li key={e.id} className={i % 3 === 1 ? "lg:mt-8" : ""}>
                <EventCard lang={lang} event={e} size="compact" tilt={i % 2 ? 0.8 : 0} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {hasTeam && (
        <section className="mt-24">
          <h2 className="mb-10 text-4xl font-extrabold text-indigo sm:text-5xl">{t.seasons.teamTitle}</h2>
          <TeamGroups lang={lang} groups={team} headingLevel={3} />
        </section>
      )}
    </div>
  );
}
