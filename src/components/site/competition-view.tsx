import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Calendar, Pin } from "@/components/icons";
import { Stamp } from "@/components/ui/stamp";
import { coverOf, type Competition } from "@/lib/data/public";
import { formatDateTime } from "@/lib/format";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import { Photo } from "./photo";
import { SectionHeading } from "./section-heading";


export function CompetitionView({
  competition,
  otherSeasons,
  lang = "en",
}: {
  competition: Competition;
  otherSeasons: { slug: string; name: string }[];
  lang?: Locale;
}) {
  const t = getDictionary(lang);
  const { season, event, results } = competition;
  const ranked = results.filter((r) => r.placement !== null);
  const unranked = results.filter((r) => r.placement === null);
  const podium = ranked.slice(0, 3);
  const restRanked = ranked.slice(3);
  const judges = event?.people.filter((p) => p.role === "judge") ?? [];
  const cover = event ? coverOf(event) : null;
  const photos = event?.images.filter((i) => i.id !== cover?.id) ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
      <Stamp tone="magenta">{`${t.season.label} ${season.name}`}</Stamp>
      <SectionHeading as="h1" className="mt-5">
        {t.competition.title}
      </SectionHeading>
      <p className="mt-4 max-w-2xl text-xl">{t.competition.intro}</p>

      {event && (
        <div className="mt-10 grid items-end gap-6 lg:grid-cols-[1.6fr_1fr]">
          {cover && <Photo path={cover.path} alt={cover.alt} priority sizes="(min-width: 1024px) 60vw, 100vw" className="sticker aspect-[16/10]" />}
          <div className="space-y-3 text-lg font-semibold">
            <p className="font-display text-3xl font-extrabold text-indigo">{event.title}</p>
            {event.date && (
              <p className="flex items-center gap-2">
                <Calendar className="text-magenta" /> {formatDateTime(event.date, lang)}
              </p>
            )}
            {event.location && (
              <p className="flex items-center gap-2">
                <Pin className="text-magenta" /> {event.location}
              </p>
            )}
            <Link href={localePath(lang, `/events/${event.slug}`)} className="inline-flex min-h-11 items-center gap-1.5 font-bold text-magenta hover:underline">
              {t.competition.eventLink} <ArrowRight size={20} />
            </Link>
          </div>
        </div>
      )}

      {podium.length > 0 && (
        <section aria-labelledby="results" className="mt-20">
          <h2 id="results" className="text-4xl font-extrabold text-indigo sm:text-5xl">
            {t.competition.results}
          </h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3 md:items-end">
            {podium.map((r, i) => (
              <li key={r.id} className={i === 0 ? "md:order-2" : i === 1 ? "md:order-1 md:mb-8" : "md:order-3 md:mb-14"}>
                <ResultCard r={r} big={i === 0} lang={lang} />
              </li>
            ))}
          </ol>
          {restRanked.length > 0 && (
            <ol className="mt-8 space-y-3">
              {restRanked.map((r) => (
                <li key={r.id}>
                  <ResultRow r={r} lang={lang} />
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {unranked.length > 0 && (
        <section aria-labelledby="finalists" className="mt-20">
          <h2 id="finalists" className="text-4xl font-extrabold text-indigo sm:text-5xl">
            {t.competition.finalists}
          </h2>
          <ul className="mt-8 space-y-3">
            {unranked.map((r) => (
              <li key={r.id}>
                <ResultRow r={r} lang={lang} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {results.length === 0 && <p className="mt-16 font-display text-3xl font-extrabold text-indigo/70">{t.competition.notYet}</p>}

      {judges.length > 0 && (
        <section aria-labelledby="judges" className="mt-20">
          <h2 id="judges" className="text-4xl font-extrabold text-indigo sm:text-5xl">
            {t.competition.judges}
          </h2>
          <ul className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-4">
            {judges.map(({ person }, i) => {
              const photo = mediaUrl(person.photo_path);
              return (
                <li key={person.id}>
                  <div className="relative aspect-square overflow-hidden rounded-[var(--radius)] border-[3px] border-ink bg-pink shadow-[var(--shadow-hard)]" style={{ transform: `rotate(${i % 2 ? 1 : -1}deg)` }}>
                    {photo ? (
                      <Image src={photo} alt={person.photo_alt ?? ""} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
                    ) : (
                      <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-display text-6xl font-extrabold text-indigo">
                        {person.name.charAt(0)}
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-lg font-extrabold text-indigo">{person.name}</p>
                  {person.headline && <p className="text-sm text-ink/80">{person.headline}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {photos.length > 0 && (
        <section aria-labelledby="day" className="mt-20">
          <h2 id="day" className="text-4xl font-extrabold text-indigo sm:text-5xl">
            {t.competition.photos}
          </h2>
          <ul className="mt-8 grid auto-rows-[10rem] grid-cols-2 gap-3 md:grid-cols-4">
            {photos.map((img, i) => (
              <li key={img.id} className={i % 5 === 0 ? "col-span-2 row-span-2" : ""}>
                <Photo path={img.path} alt={img.alt} sizes="(min-width: 768px) 50vw, 100vw" className="size-full rounded-xl border-[3px] border-ink" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {otherSeasons.length > 0 && (
        <nav aria-label={t.seasons.title} className="mt-20 flex flex-wrap gap-2">
          {otherSeasons.map((s) => (
            <Link key={s.slug} href={localePath(lang, `/competition/${s.slug}`)} className="btn bg-white text-ink">
              {t.competition.title} {s.name}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}

function Logo({ path, name, size }: { path: string | null; name: string; size: string }) {
  const src = mediaUrl(path);
  return (
    <span className={`relative grid shrink-0 place-items-center overflow-hidden rounded-2xl border-[3px] border-ink bg-white ${size}`}>
      {src ? (
        <Image src={src} alt={`${name} logo`} fill sizes="96px" className="object-contain p-1.5" />
      ) : (
        <span aria-hidden="true" className="font-display text-2xl font-extrabold text-magenta">
          {name.charAt(0)}
        </span>
      )}
    </span>
  );
}

function ResultCard({ r, big, lang }: { r: Competition["results"][number]; big: boolean; lang: Locale }) {
  const t = getDictionary(lang);
  return (
    <Link href={localePath(lang, `/startups/${r.startup.slug}`)} className="group block">
      <article className={`sticker p-6 ${big ? "bg-magenta text-white" : "bg-white"}`}>
        <p className={`font-display leading-none font-extrabold tabular-nums ${big ? "text-8xl text-white" : "text-6xl text-magenta"}`}>
          <span className="sr-only">{t.competition.place} </span>
          {r.placement}
        </p>
        <div className="mt-5 flex items-center gap-3">
          <Logo path={r.startup.logo_path} name={r.startup.name} size="size-14" />
          <h3 className={`text-2xl font-extrabold group-hover:underline ${big ? "text-white" : "text-indigo"}`}>{r.startup.name}</h3>
        </div>
        {r.award && <p className={`mt-3 stamp ${big ? "text-white" : "text-indigo"}`}>{r.award}</p>}
        {r.judges_note && (
          <blockquote className={`mt-4 border-s-4 ps-3 italic ${big ? "border-white" : "border-magenta"}`}>
            <span className="sr-only">{t.competition.judgesNote}: </span>
            {r.judges_note}
          </blockquote>
        )}
      </article>
    </Link>
  );
}

function ResultRow({ r, lang }: { r: Competition["results"][number]; lang: Locale }) {
  return (
    <Link href={localePath(lang, `/startups/${r.startup.slug}`)} className="group flex flex-wrap items-center gap-4 rounded-[var(--radius)] border-[3px] border-ink bg-white p-4 hover:bg-lavender">
      {r.placement !== null && <span className="w-12 font-display text-4xl font-extrabold text-magenta tabular-nums">{r.placement}</span>}
      <Logo path={r.startup.logo_path} name={r.startup.name} size="size-12" />
      <span className="min-w-0 flex-1">
        <span className="block text-xl font-extrabold text-indigo group-hover:underline">{r.startup.name}</span>
        {r.startup.tagline && <span className="block text-ink/80">{r.startup.tagline}</span>}
      </span>
      {r.award && <span className="stamp text-indigo">{r.award}</span>}
      {r.judges_note && <p className="basis-full ps-16 text-ink/80 italic">{r.judges_note}</p>}
    </Link>
  );
}
