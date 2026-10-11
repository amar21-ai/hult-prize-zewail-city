import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Calendar, Pin } from "@/components/icons";
import { Stamp } from "@/components/ui/stamp";
import { coverOf } from "@/lib/data/public";
import { formatDateTime, formatNumber } from "@/lib/format";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import { eventTypeLabel, personRoleLabel } from "@/lib/labels";
import { mediaUrl } from "@/lib/media";
import type { EventWithRelations } from "@/lib/types";
import { Photo } from "./photo";


// Varied tile shapes so the gallery reads like a contact sheet, not a grid of clones.
const GALLERY_SPANS = [
  "col-span-2 row-span-2",
  "col-span-1 row-span-1",
  "col-span-1 row-span-2",
  "col-span-1 row-span-1",
  "col-span-2 row-span-1",
  "col-span-1 row-span-1",
];

export function EventDetail({
  event,
  academy,
  lang = "en",
}: {
  event: EventWithRelations;
  academy?: { title: string; track: string; number: number } | null;
  lang?: Locale;
}) {
  const t = getDictionary(lang);
  const cover = coverOf(event);
  const gallery = event.images.filter((i) => i.id !== cover?.id);
  const stats = [
    event.attendee_count ? { value: formatNumber(event.attendee_count, lang), label: t.events.attendees } : null,
    event.registrations_count ? { value: formatNumber(event.registrations_count, lang), label: t.events.registrations } : null,
    event.schools_represented ? { value: formatNumber(event.schools_represented, lang), label: t.events.schools } : null,
    event.feedback_score !== null && event.feedback_score !== undefined
      ? { value: `${event.feedback_score}${t.events.outOf10}`, label: t.events.feedback }
      : null,
  ].filter(Boolean) as { value: string; label: string }[];

  return (
    <article>
      <header className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-10">
        <Link href={localePath(lang, "/events")} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-indigo hover:text-magenta">
          <ArrowLeft size={20} /> {t.events.back}
        </Link>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Stamp tone="magenta">{eventTypeLabel(event.type, lang)}</Stamp>
          {event.season && (
            <Stamp tone="indigo" tilt={2}>
              {t.season.label} {event.season.name}
            </Stamp>
          )}
        </div>
        <h1 dir="auto" className="mt-5 max-w-5xl text-[clamp(2.5rem,8vw,6rem)] font-extrabold text-indigo">{event.title}</h1>
        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2 text-lg font-semibold">
          {event.date && (
            <div className="flex items-center gap-2">
              <dt className="sr-only">{t.events.when}</dt>
              <Calendar className="text-magenta" />
              <dd>{formatDateTime(event.date, lang)}</dd>
            </div>
          )}
          {event.location && (
            <div className="flex items-center gap-2">
              <dt className="sr-only">{t.events.where}</dt>
              <Pin className="text-magenta" />
              <dd>{event.location}</dd>
            </div>
          )}
        </dl>
      </header>

      {cover && (
        <div className="mx-auto mt-8 max-w-7xl px-4 sm:px-6">
          <Photo
            path={cover.path}
            alt={cover.alt}
            priority
            sizes="(min-width: 1280px) 1232px, 100vw"
            className="sticker aspect-[4/3] sm:aspect-[21/9]"
          />
        </div>
      )}

      <div className="mx-auto mt-10 grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-10">
          {event.summary && (
            <p dir="auto" className="max-w-prose text-xl leading-relaxed whitespace-pre-line">
              {event.summary}
            </p>
          )}

          {academy && (
            <p className="inline-block rounded-xl border-2 border-indigo bg-lavender px-4 py-3 font-semibold">
              {t.events.partOfAcademy}:{" "}
              <Link href={localePath(lang, "/academy")} className="font-bold text-indigo underline underline-offset-4">
                {academy.track === "open" ? t.academy.openTrack : t.academy.teamTrack} · {t.academy.session} {academy.number}
              </Link>
            </p>
          )}

          {event.points_covered.length > 0 && (
            <section>
              <h2 className="text-3xl font-extrabold text-indigo sm:text-4xl">{t.events.pointsCovered}</h2>
              <ol className="mt-6 space-y-4">
                {event.points_covered.map((point, i) => (
                  <li key={i} className="flex gap-4">
                    <span className="font-display text-4xl leading-none font-extrabold text-magenta tabular-nums">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span dir="auto" className="pt-1.5 text-lg">{point}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>

        <aside className="space-y-8">
          {stats.length > 0 && (
            <dl className="grid grid-cols-2 gap-3">
              {stats.map((s, i) => (
                <div
                  key={s.label}
                  className={`sticker p-4 ${i === 0 ? "col-span-2 bg-magenta text-white" : "bg-white"}`}
                  style={{ transform: `rotate(${i % 2 ? 1 : -1}deg)` }}
                >
                  <dd className={`font-display leading-none font-extrabold ${i === 0 ? "text-6xl sm:text-7xl" : "text-4xl text-indigo"}`}>{s.value}</dd>
                  <dt className="mt-1 font-semibold">{s.label}</dt>
                </div>
              ))}
            </dl>
          )}

          {event.people.length > 0 && (
            <section>
              <h2 className="text-2xl font-extrabold text-indigo">{t.events.people}</h2>
              <ul className="mt-4 space-y-3">
                {event.people.map(({ person, role }) => {
                  const photo = mediaUrl(person.photo_path);
                  return (
                    <li key={`${person.id}-${role}`} className="flex items-center gap-3">
                      {photo ? (
                        <Image
                          src={photo}
                          alt={person.photo_alt ?? ""}
                          width={56}
                          height={56}
                          className="size-14 rounded-full border-[3px] border-ink object-cover"
                        />
                      ) : (
                        <span aria-hidden="true" className="grid size-14 place-items-center rounded-full border-[3px] border-ink bg-pink font-display text-xl font-extrabold">
                          {person.name.charAt(0)}
                        </span>
                      )}
                      <span>
                        <span className="block font-bold">{person.name}</span>
                        <span className="block text-sm text-ink/75">
                          {personRoleLabel(role, lang)}
                          {person.headline ? ` · ${person.headline}` : ""}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </aside>
      </div>

      {gallery.length > 0 && (
        <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
          <h2 className="text-3xl font-extrabold text-indigo sm:text-4xl">{t.events.gallery}</h2>
          <ul className="mt-6 grid auto-rows-[9rem] grid-cols-2 gap-3 sm:auto-rows-[12rem] md:grid-cols-4">
            {gallery.map((img, i) => (
              <li key={img.id} className={GALLERY_SPANS[i % GALLERY_SPANS.length]}>
                <figure className="relative size-full">
                  <a href={mediaUrl(img.path) ?? "#"} target="_blank" rel="noopener" className="block size-full">
                    <Photo path={img.path} alt={img.alt} sizes="(min-width: 768px) 50vw, 100vw" className="size-full rounded-xl border-[3px] border-ink" />
                  </a>
                  {img.caption && (
                    <figcaption className="absolute inset-x-2 bottom-2 rounded-md bg-ink/85 px-2 py-1 text-sm text-white">{img.caption}</figcaption>
                  )}
                </figure>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
