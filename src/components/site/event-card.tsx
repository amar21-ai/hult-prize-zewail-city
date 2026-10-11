import Link from "next/link";
import { Calendar, People } from "@/components/icons";
import { Stamp } from "@/components/ui/stamp";
import { coverOf } from "@/lib/data/public";
import { formatDate, formatNumber } from "@/lib/format";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import { eventTypeLabel } from "@/lib/labels";
import type { EventWithRelations } from "@/lib/types";
import { Photo } from "./photo";


type Size = "feature" | "tall" | "wide" | "compact";

const shapes: Record<Size, { photo: string; title: string; sizes: string }> = {
  feature: { photo: "aspect-[4/3] md:aspect-[16/10]", title: "text-3xl sm:text-5xl", sizes: "(min-width: 1024px) 66vw, 100vw" },
  tall: { photo: "aspect-[4/5]", title: "text-2xl sm:text-3xl", sizes: "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" },
  wide: { photo: "aspect-[16/9]", title: "text-2xl sm:text-3xl", sizes: "(min-width: 1024px) 50vw, 100vw" },
  compact: { photo: "aspect-[3/2]", title: "text-xl sm:text-2xl", sizes: "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" },
};

/** Event card where the photo leads. Without a photo it becomes a bold colour block. */
export function EventCard({
  event,
  size = "compact",
  tilt = 0,
  priority = false,
  basePath = "/events",
  headingLevel = "h3",
  lang = "en",
}: {
  lang?: Locale;
  event: EventWithRelations;
  size?: Size;
  tilt?: number;
  priority?: boolean;
  basePath?: string;
  /** Match the page outline: h2 when the card sits directly under the page h1. */
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  const t = getDictionary(lang);
  const cover = coverOf(event);
  const shape = shapes[size];
  const upcoming = event.date && new Date(event.date).getTime() > Date.now();

  return (
    <Link
      href={localePath(lang, `${basePath}/${event.slug}`)}
      className="group block rounded-[var(--radius)] transition-transform duration-150 hover:-translate-y-1 focus-visible:-translate-y-1"
      style={tilt ? { transform: `rotate(${tilt}deg)` } : undefined}
    >
      <article className="sticker overflow-hidden">
        {cover ? (
          <Photo path={cover.path} alt={cover.alt} sizes={shape.sizes} priority={priority} className={`${shape.photo} border-b-[3px] border-ink`} />
        ) : (
          <div
            aria-hidden="true"
            className={`${shape.photo} flex items-end border-b-[3px] border-ink bg-indigo p-5 font-display text-[clamp(3rem,8vw,6rem)] leading-none font-extrabold text-magenta`}
          >
            {eventTypeLabel(event.type, lang).split(" ")[0]}
          </div>
        )}
        <div className="relative p-4 sm:p-5">
          <div className="absolute -top-4 start-4">
            <Stamp tone="white" className="bg-ink" tilt={-4}>
              {upcoming ? t.home.nextUp : eventTypeLabel(event.type, lang)}
            </Stamp>
          </div>
          <Heading dir="auto" className={`mt-2 font-extrabold text-indigo group-hover:text-magenta ${shape.title}`}>{event.title}</Heading>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-ink/75">
            {event.date && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={18} /> {formatDate(event.date, {}, lang)}
              </span>
            )}
            {event.attendee_count ? (
              <span className="inline-flex items-center gap-1.5">
                <People size={18} /> {formatNumber(event.attendee_count, lang)} {t.events.attendees}
              </span>
            ) : null}
          </p>
        </div>
      </article>
    </Link>
  );
}
