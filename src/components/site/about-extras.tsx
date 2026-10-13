import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { Stamp } from "@/components/ui/stamp";
import { getDictionary, type Locale } from "@/lib/i18n";

// Official Hult Prize photos (from hultprize.org; used as an official campus program).
const STAGE_PHOTOS = [
  "/hult/stage-1-qualifiers.webp",
  "/hult/stage-2-nationals.webp",
  "/hult/stage-3-incubator.webp",
  "/hult/stage-4-accelerator.webp",
  "/hult/stage-5-finals.webp",
];

/** Wide stage photo under the page title. */
export function AboutHero({ lang }: { lang: Locale }) {
  const t = getDictionary(lang).about;
  return (
    <div className="sticker relative aspect-[4/3] overflow-hidden sm:aspect-[2.66/1]">
      <Image
        src="/hult/finals-pitch.webp"
        alt={t.heroAlt}
        fill
        priority
        quality={90}
        sizes="(min-width: 1280px) 1232px, 100vw"
        className="object-cover object-[68%_center]"
      />
    </div>
  );
}

/** Big numbers on an indigo band. Facts live in the dictionaries with their source. */
export function AboutNumbers({ lang }: { lang: Locale }) {
  const t = getDictionary(lang).about;
  return (
    <section aria-labelledby="numbers-title" className="sticker bg-indigo p-6 text-white sm:p-10">
      <h2 id="numbers-title" className="text-sm font-extrabold tracking-[0.14em] text-pink uppercase">
        {t.numbersTitle}
      </h2>
      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
        {t.numbers.map((n) => (
          <div key={n.value} className="flex flex-col-reverse">
            <dt className="mt-1 text-base leading-snug text-white/85">{n.label}</dt>
            <dd dir="ltr" className="font-display text-[clamp(2.5rem,7vw,4.5rem)] leading-none font-extrabold text-white rtl:text-end">
              {n.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-sm text-white/70">{t.source}</p>
    </section>
  );
}

/** The five rounds as a journey: a row of steps on wide screens, a vertical line on phones. */
export function AboutJourney({ lang }: { lang: Locale }) {
  const t = getDictionary(lang).about;
  const last = t.stages.length - 1;
  return (
    <section aria-labelledby="journey-title">
      <h2 id="journey-title" className="text-[clamp(2rem,5vw,3.75rem)] font-extrabold text-indigo">
        {t.journeyTitle}
      </h2>
      <p className="mt-3 max-w-2xl text-xl">{t.journeyIntro}</p>
      <ol className="relative mt-10 grid gap-8 lg:grid-cols-5 lg:gap-5">
        {/* The connecting line: down the side on phones, across on wide screens. */}
        <span aria-hidden="true" className="absolute start-[1.6rem] top-4 bottom-4 border-s-[3px] border-dashed border-indigo/40 lg:start-8 lg:end-8 lg:top-[1.6rem] lg:bottom-auto lg:border-s-0 lg:border-t-[3px]" />
        {t.stages.map((s, i) => (
          <li key={s.name} className="relative grid grid-cols-[3.25rem_1fr] gap-4 lg:grid-cols-1 lg:gap-0">
            <span
              aria-hidden="true"
              className={`relative grid size-13 place-items-center rounded-full border-[3px] border-ink font-display text-xl font-extrabold shadow-[3px_3px_0_0_var(--ink)] ${
                i === 0 ? "bg-magenta text-white" : i === last ? "bg-pink text-ink" : "bg-white text-indigo"
              }`}
            >
              {i + 1}
            </span>
            <div className="lg:mt-5">
              <div className="sticker relative mb-4 aspect-[16/9] overflow-hidden">
                <Image src={STAGE_PHOTOS[i]} alt={s.alt} fill sizes="(min-width: 1024px) 230px, 80vw" className="object-cover" />
              </div>
              {i === 0 && (
                <Stamp tone="magenta" className="mb-2">
                  {t.youAreHere}
                </Stamp>
              )}
              <p className="text-sm font-bold tracking-wide text-magenta uppercase">{s.when}</p>
              <h3 className="mt-1 text-2xl font-extrabold text-indigo">{s.name}</h3>
              <p className="mt-2 text-ink/85">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Founder quote, set large, next to his portrait. */
export function AboutQuote({ lang }: { lang: Locale }) {
  const t = getDictionary(lang).about;
  return (
    <figure className="mx-auto grid max-w-5xl items-center gap-8 md:grid-cols-[minmax(0,16rem)_1fr]">
      <div className="sticker relative mx-auto aspect-square w-48 -rotate-2 overflow-hidden md:w-full">
        <Image src="/hult/bertil-hult.webp" alt={t.quotePhotoAlt} fill sizes="(min-width: 768px) 256px, 192px" className="object-cover" />
      </div>
      <div className="sticker relative rotate-1 bg-pink p-8 sm:p-12">
        <span aria-hidden="true" className="absolute -top-8 start-6 font-display text-8xl leading-none font-extrabold text-indigo">
          “
        </span>
        <blockquote className="font-display text-[clamp(1.6rem,4vw,2.75rem)] leading-tight font-extrabold text-ink">{t.quote}</blockquote>
        <figcaption className="mt-5 font-semibold text-ink/80">{t.quoteBy}</figcaption>
      </div>
    </figure>
  );
}

/** Homepage version of the journey: just the five rounds, linking to the About page. */
export function JourneyStrip({ lang, href, cta }: { lang: Locale; href: string; cta: string }) {
  const t = getDictionary(lang).about;
  return (
    <section aria-labelledby="journey-strip-title" className="sticker bg-white p-6 sm:p-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="journey-strip-title" className="text-4xl font-extrabold text-indigo sm:text-5xl">
          {t.journeyTitle}
        </h2>
        <Link href={href} className="inline-flex min-h-11 items-center gap-1.5 text-lg font-bold text-magenta hover:underline">
          {cta} <ArrowRight />
        </Link>
      </div>
      <ol className="relative mt-8 grid grid-cols-1 gap-5 sm:grid-cols-5 sm:gap-3">
        <span aria-hidden="true" className="absolute start-[1.35rem] top-3 bottom-3 border-s-[3px] border-dashed border-indigo/40 sm:start-6 sm:end-6 sm:top-[1.35rem] sm:bottom-auto sm:border-s-0 sm:border-t-[3px]" />
        {t.stages.map((s, i) => (
          <li key={s.name} className="relative flex items-center gap-4 sm:flex-col sm:items-start sm:gap-3">
            <span
              aria-hidden="true"
              className={`grid size-11 shrink-0 place-items-center rounded-full border-[3px] border-ink font-display text-lg font-extrabold ${
                i === 0 ? "bg-magenta text-white" : i === t.stages.length - 1 ? "bg-pink text-ink" : "bg-white text-indigo"
              }`}
            >
              {i + 1}
            </span>
            <div>
              <p className="text-xs font-bold tracking-wide text-magenta uppercase">{s.when}</p>
              <p className="font-display text-lg leading-tight font-extrabold text-indigo">{s.name}</p>
              {i === 0 && (
                <Stamp tone="magenta" className="mt-1.5 text-[0.65rem]">
                  {t.youAreHere}
                </Stamp>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
