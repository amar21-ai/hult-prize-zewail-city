import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { JourneyStrip } from "@/components/site/about-extras";
import { EmptyState } from "@/components/site/empty-state";
import { EventCard } from "@/components/site/event-card";
import { NewsCoverFrame } from "@/components/site/news-article";
import { SponsorLogo } from "@/components/site/sponsor-logo";
import { StartupCard } from "@/components/site/startup-card";
import { Squiggle } from "@/components/ui/squiggle";
import { ButtonLink } from "@/components/ui/button";
import { Stamp } from "@/components/ui/stamp";
import {
  computeImpact,
  getCurrentSeason,
  getEvents,
  getSeasonStats,
  getAnnouncements,
  getSiteSettings,
  getSponsors,
  getStartups,
  getTeam,
  type TeamGroup,
} from "@/lib/data/public";
import { formatDate, formatNumber } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { excerpt } from "@/lib/text";
import type { EventWithRelations, SeasonStats, Sponsor } from "@/lib/types";
import { getDictionary, localePath, langFrom } from "@/lib/i18n";
import { allInLang } from "@/lib/i18n/content";


export const revalidate = 3600;

export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await langFrom(params);
  const t = getDictionary(lang);
  const [season, settings] = await Promise.all([getCurrentSeason(), getSiteSettings()]);
  const [[events, stats, team, sponsors], news, allStartups] = await Promise.all([
    season
      ? Promise.all([getEvents({ seasonId: season.id }), getSeasonStats(season.id), getTeam(season.id), getSponsors(season.id)])
      : Promise.resolve([[], null, [], []] as [EventWithRelations[], SeasonStats | null, TeamGroup[], Sponsor[]]),
    getAnnouncements(3),
    getStartups(),
  ]);
  // Featured: this season's public startups first, then earlier ones.
  const startups = [...allStartups].sort((a, b) => Number(b.season_id === season?.id) - Number(a.season_id === season?.id)).slice(0, 3);

  const impact = computeImpact(events, stats);
  const now = Date.now();
  const upcoming = events
    .filter((e) => e.date && new Date(e.date).getTime() > now)
    .sort((a, b) => a.date!.localeCompare(b.date!));
  const past = events.filter((e) => !upcoming.includes(e));
  const next = upcoming[0] ?? null;
  const recent = past.slice(0, 3);
  const board = team.flatMap((g) => g.members);
  const hasBoard = board.length > 0;
  const faces = board.filter((m) => m.photo_path).slice(0, 7);

  const bigNumbers = [
    { value: impact.eventsHeld, label: t.home.eventsHeld },
    { value: impact.totalAttendees, label: t.home.attendees },
    { value: impact.schools ?? 0, label: t.home.schools },
  ].filter((n) => n.value > 0);
  // Early in a season one or two events make the numbers look thin, so the section
  // waits for a few events, or for the season figures the admin enters.
  const MIN_EVENTS_FOR_NUMBERS = 3;
  const showNumbers = impact.eventsHeld >= MIN_EVENTS_FOR_NUMBERS || impact.funnel.length > 0;

  const heroTitle = settings?.hero_title?.trim();

  return (
    <>
      {/* Hero: title on one side, a stage photo with the $1M badge on the other */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-8 sm:px-6 sm:pt-14 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
        <div>
        {season && <Stamp tone="magenta">{`${t.season.label} ${season.name}`}</Stamp>}
        <h1 className="mt-6 text-[clamp(3rem,11vw,7.25rem)] font-extrabold text-indigo lg:text-[clamp(4rem,6vw,5.6rem)]">
          {heroTitle ? (
            heroTitle
          ) : (
            <>
              {t.home.heroLine1}
              <br />
              <span className="text-magenta">
                {t.home.heroPre}
                <Squiggle color="var(--indigo)">{t.home.heroMark}</Squiggle>
                {t.home.heroPost}
              </span>
            </>
          )}
        </h1>
        <p dir="auto" className="mt-6 max-w-xl text-xl sm:text-2xl">{settings?.hero_subtitle || t.home.heroTagline}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href={localePath(lang, "/find-a-team")}>
            {t.findTeam.navCta} <ArrowRight />
          </ButtonLink>
          <ButtonLink href={localePath(lang, "/about")} variant="secondary">
            {t.nav.about}
          </ButtonLink>
        </div>
        </div>
        <div className="relative mx-2 sm:mx-6 lg:mx-0">
          <div className="sticker relative aspect-[4/3] rotate-2 overflow-hidden">
            <Image src="/hult/ecopack-global-finals.webp" alt={t.home.heroPhotoAlt} fill priority quality={90} sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
            <p className="absolute end-3 top-3 rounded-full border-2 border-ink bg-white px-3 py-1 text-sm font-bold text-indigo">{t.home.heroPhotoCaption}</p>
          </div>
          <p className="absolute -bottom-7 -start-3 grid size-32 -rotate-12 place-items-center rounded-full border-[3px] border-ink bg-magenta text-center text-white shadow-[4px_4px_0_0_var(--ink)] sm:size-36">
            <span>
              <span dir="ltr" className="block font-display text-3xl leading-none font-extrabold sm:text-4xl">{t.home.prizeBadge}</span>
              <span className="mt-1 block text-sm font-bold">{t.home.prizeBadgeLabel}</span>
            </span>
          </p>
        </div>
      </section>

      {/* The five rounds, with Zewail City at the start */}
      <div className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <JourneyStrip lang={lang} href={localePath(lang, "/about")} cta={t.home.journeyCta} />
      </div>

      {/* Next event, or the latest one */}
      {(next || recent[0]) && (
        <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
          <div className="grid items-end gap-8 lg:grid-cols-[1.6fr_1fr]">
            <EventCard lang={lang} event={next ?? recent[0]} size="feature" priority headingLevel="h2" />
            <div className="space-y-4 lg:pb-6">
              <Stamp tone="indigo" tilt={3} className="text-base">
                {next ? t.home.nextUp : t.home.latest}
              </Stamp>
              {upcoming.length > 1 && (
                <ul className="space-y-3">
                  {upcoming.slice(1, 4).map((e) => (
                    <li key={e.id}>
                      <EventCard lang={lang} event={e} size="compact" headingLevel="h2" />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Impact numbers */}
      {showNumbers && (
        <section aria-labelledby="numbers" className="mt-20 border-y-[3px] border-ink bg-indigo py-14 text-white sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 id="numbers" className="text-3xl font-extrabold sm:text-5xl">
              {t.home.numbersTitle}
            </h2>
            {bigNumbers.length > 0 && (
              <dl className="mt-10 grid gap-8 sm:grid-cols-3">
                {bigNumbers.map((n) => (
                  <div key={n.label}>
                    <dd className="font-display text-[clamp(3.5rem,10vw,6.5rem)] leading-[0.9] font-extrabold text-pink tabular-nums">
                      {formatNumber(n.value, lang)}
                    </dd>
                    <dt className="mt-2 text-xl font-bold">{n.label}</dt>
                  </div>
                ))}
              </dl>
            )}

            {impact.funnel.length > 0 && (
              <div className="mt-20">
                <h3 className="text-2xl font-extrabold sm:text-3xl">{t.home.funnelTitle}</h3>
                <ol className="mt-8 space-y-3">
                  {impact.funnel.map((step, i) => {
                    const max = impact.funnel[0].value;
                    const width = Math.max(18, Math.round((step.value / max) * 100));
                    return (
                      <li key={step.key} className="flex items-center gap-4">
                        <div
                          className="flex min-h-16 items-center justify-between gap-3 rounded-xl border-[3px] border-ink bg-white px-4 text-ink shadow-[var(--shadow-hard-magenta)]"
                          style={{ width: `${Math.min(width, 100 - i * 2)}%`, marginInlineStart: `${i * 2}%` }}
                        >
                          <span className="font-display text-3xl font-extrabold text-magenta tabular-nums sm:text-4xl">
                            {formatNumber(step.value, lang)}
                          </span>
                          <span className="text-end font-bold">{t.home.funnel[step.key as keyof typeof t.home.funnel]}</span>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Recent events */}
      {past.length > (next ? 0 : 1) && (
        <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-4xl font-extrabold text-indigo sm:text-6xl">{t.home.recentEvents}</h2>
            <Link href={localePath(lang, "/events")} className="inline-flex min-h-11 items-center gap-1.5 text-lg font-bold text-magenta hover:underline">
              {t.home.allEvents} <ArrowRight />
            </Link>
          </div>
          <ul className="mt-8 grid gap-6 md:grid-cols-3">
            {(next ? recent : recent.slice(1)).map((e, i) => (
              <li key={e.id} className={i === 1 ? "md:mt-12" : ""}>
                <EventCard lang={lang} event={e} size={i === 1 ? "tall" : "compact"} tilt={i === 2 ? 1.2 : i === 0 ? -0.8 : 0} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* News */}
      {news.length > 0 && (
        <section aria-labelledby="home-news" className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="home-news" className="text-4xl font-extrabold text-indigo sm:text-6xl">
              {t.news.latest}
            </h2>
            <Link href={localePath(lang, "/news")} className="inline-flex min-h-11 items-center gap-1.5 text-lg font-bold text-magenta hover:underline">
              {t.news.allNews} <ArrowRight />
            </Link>
          </div>
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {allInLang(lang, news).map((p, i) => (
              <li key={p.id}>
                <Link
                  href={localePath(lang, `/news/${p.slug}`)}
                  className={`sticker group flex h-full flex-col overflow-hidden p-5 transition-transform hover:-translate-y-1 ${i === 0 ? "bg-lavender" : "bg-white"}`}
                >
                  {p.cover_path && (
                    <NewsCoverFrame post={p} sizes="(min-width: 768px) 400px, 100vw" className="-mx-5 -mt-5 mb-4 border-b-[3px] border-ink" />
                  )}
                  <time dateTime={p.published_at ?? p.created_at} className="text-sm font-bold text-indigo">
                    {formatDate(p.published_at ?? p.created_at, {}, lang)}
                  </time>
                  <h3 dir="auto" className="mt-2 text-2xl font-extrabold text-indigo group-hover:underline">{p.title}</h3>
                  {p.body && <p dir="auto" className="mt-2 text-ink/80">{excerpt(p.body, 120)}</p>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Featured startups */}
      {startups.length > 0 && (
        <section aria-labelledby="home-startups" className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="home-startups" className="text-4xl font-extrabold text-indigo sm:text-6xl">
              {t.startups.featured}
            </h2>
            <Link href={localePath(lang, "/startups")} className="inline-flex min-h-11 items-center gap-1.5 text-lg font-bold text-magenta hover:underline">
              {t.startups.allStartups} <ArrowRight />
            </Link>
          </div>
          <ul className="mt-8 grid gap-6 md:grid-cols-3">
            {startups.map((s, i) => (
              <li key={s.id} className={i === 1 ? "md:mt-10" : ""}>
                <StartupCard lang={lang} startup={s} index={i} headingLevel="h3" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Academy + team teasers */}
      <section className="mx-auto mt-20 grid max-w-7xl gap-6 px-4 sm:px-6 md:grid-cols-[1.3fr_1fr]">
        <Link href={localePath(lang, "/academy")} className="sticker group block -rotate-1 bg-pink p-6 transition-transform hover:rotate-0 sm:p-10">
          <h2 className="text-4xl font-extrabold text-ink sm:text-6xl">{t.home.academyTitle}</h2>
          <p className="mt-4 max-w-md text-lg font-semibold">{t.home.academyBody}</p>
          <span className="mt-6 inline-flex items-center gap-2 text-lg font-extrabold group-hover:underline">
            {t.home.academyCta} <ArrowRight />
          </span>
        </Link>
        {hasBoard && (
          <Link href={localePath(lang, "/team")} className="sticker group flex flex-col justify-end bg-lavender p-6 sm:p-10 md:mt-10">
            {faces.length > 0 && (
              <ul aria-hidden="true" className="mb-6 flex flex-wrap ps-3">
                {faces.map((m) => (
                  <li key={m.id} className="relative -ms-3 size-14 overflow-hidden rounded-full border-[3px] border-ink bg-white sm:size-16">
                    <Image src={mediaUrl(m.photo_path)!} alt="" fill sizes="64px" className="object-cover" />
                  </li>
                ))}
                {board.length > faces.length && (
                  <li className="-ms-3 grid size-14 place-items-center rounded-full border-[3px] border-ink bg-indigo font-display font-extrabold text-white sm:size-16">
                    +{board.length - faces.length}
                  </li>
                )}
              </ul>
            )}
            <p className="font-bold text-indigo">
              <span className="font-display text-2xl font-extrabold">{formatNumber(board.length, lang)}</span> {t.home.boardCount}
            </p>
            <h2 className="mt-1 text-3xl font-extrabold text-indigo sm:text-5xl">{t.team.title}</h2>
            <span className="mt-4 inline-flex items-center gap-2 text-lg font-extrabold text-indigo group-hover:underline">
              {t.home.teamCta} <ArrowRight />
            </span>
          </Link>
        )}
      </section>

      {/* Find a team */}
      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <div className="sticker grid items-center gap-8 bg-indigo p-6 text-white sm:p-10 md:grid-cols-[1fr_minmax(0,24rem)] lg:gap-14">
          <div>
            <h2 className="text-3xl font-extrabold text-pink sm:text-5xl">{t.home.findTitle}</h2>
            <p className="mt-3 max-w-xl text-lg">{t.home.findBody}</p>
            {/* A campus team that went far: proof that forming a team is worth it. */}
            <p className="mt-4 max-w-xl text-lg font-bold">{t.home.findProof}</p>
            <ButtonLink href={localePath(lang, "/find-a-team")} className="mt-6 bg-magenta text-white">
              {t.findTeam.navCta} <ArrowRight />
            </ButtonLink>
          </div>
          <figure className="relative mx-2 md:mx-0">
            <div className="relative aspect-[4/3] -rotate-2 overflow-hidden rounded-xl border-[3px] border-ink shadow-[6px_6px_0_0_var(--ink)]">
              <Image src="/club/reno-mof-nationals-2026.webp" alt={t.home.findPhotoAlt} fill sizes="(min-width: 768px) 384px, 100vw" className="object-cover" />
            </div>
            <figcaption className="absolute -bottom-4 start-4 rotate-1 rounded-full border-2 border-ink bg-pink px-3 py-1 text-sm font-extrabold text-ink">
              {t.home.findPhotoCaption}
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Sponsors strip */}
      {sponsors.length > 0 && (
        <section aria-labelledby="home-sponsors" className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
          <h2 id="home-sponsors" className="text-sm font-extrabold tracking-[0.14em] text-magenta uppercase">
            {t.sponsors.strip}
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {sponsors.slice(0, 12).map((s) => (
              <li key={s.id}>
                <SponsorLogo sponsor={s} />
              </li>
            ))}
          </ul>
          <Link href={localePath(lang, "/sponsors")} className="mt-4 inline-flex min-h-11 items-center gap-1.5 font-bold text-indigo hover:underline">
            {t.sponsors.title} <ArrowRight size={20} />
          </Link>
        </section>
      )}

      {events.length === 0 && (
        <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
          <EmptyState lang={lang} title={t.home.comingTitle} body={t.home.comingBody} stamp={t.common.soon} />
        </section>
      )}
    </>
  );
}
