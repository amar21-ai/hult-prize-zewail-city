import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Link as LinkIcon } from "@/components/icons";
import { EmptyState } from "@/components/site/empty-state";
import { Markdown } from "@/components/site/markdown";
import { SectionHeading } from "@/components/site/section-heading";
import { Stamp } from "@/components/ui/stamp";
import { getAcademy, getCurrentSeason, type AcademySessionWithEvent } from "@/lib/data/public";
import { getDictionary, localePath, langFrom, type Locale } from "@/lib/i18n";
import { allInLang } from "@/lib/i18n/content";


export const revalidate = 3600;
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const t = getDictionary(await langFrom(params));
  return { title: t.academy.title, description: t.academy.intro };
}

function SessionCard({ s, tone, tilt, lang }: { s: AcademySessionWithEvent; tone: "light" | "dark"; tilt: number; lang: Locale }) {
  const t = getDictionary(lang);
  const dark = tone === "dark";
  return (
    <article
      className={`sticker flex h-full flex-col p-5 sm:p-6 ${dark ? "bg-indigo text-white" : "bg-white"}`}
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className={`font-display text-7xl leading-[0.8] font-extrabold tabular-nums ${dark ? "text-pink" : "text-magenta"}`}
        >
          {s.number}
        </span>
        <h3 dir="auto" className={`min-w-0 pt-1 text-2xl font-extrabold [overflow-wrap:anywhere] hyphens-auto sm:text-3xl ${dark ? "text-white" : "text-indigo"}`}>
          <span className="sr-only">
            {t.academy.session} {s.number}:{" "}
          </span>
          {s.title}
        </h3>
      </div>
      {s.content && <Markdown className={`mt-4 ${dark ? "text-white/90" : ""}`}>{s.content}</Markdown>}
      {s.deliverable && (
        <p className={`mt-5 rounded-xl border-2 p-3 ${dark ? "border-pink" : "border-indigo bg-white"}`}>
          <span className={`block text-xs font-extrabold tracking-[0.12em] uppercase ${dark ? "text-pink" : "text-magenta"}`}>
            {t.academy.deliverable}
          </span>
          <span dir="auto" className="mt-1 block text-lg font-bold">{s.deliverable}</span>
        </p>
      )}
      {(s.event || s.slides_url || s.recording_url) && (
        <div className="mt-auto flex flex-wrap gap-x-5 gap-y-1 pt-5 font-bold">
          {s.event && (
            <Link href={localePath(lang, `/events/${s.event.slug}`)} className={`inline-flex min-h-11 items-center gap-1.5 underline-offset-4 hover:underline ${dark ? "text-pink" : "text-magenta"}`}>
              {t.academy.seeEvent} <ArrowRight size={20} />
            </Link>
          )}
          {s.slides_url && (
            <a href={s.slides_url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 underline underline-offset-4">
              <LinkIcon size={18} /> {t.academy.slides}
            </a>
          )}
          {s.recording_url && (
            <a href={s.recording_url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 underline underline-offset-4">
              <LinkIcon size={18} /> {t.academy.recording}
            </a>
          )}
        </div>
      )}
    </article>
  );
}

export default async function AcademyPage({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await langFrom(params);
  const t = getDictionary(lang);
  const season = await getCurrentSeason();
  const sessions = season ? allInLang(lang, await getAcademy(season.id)) : [];
  const open = sessions.filter((s) => s.track === "open");
  const team = sessions.filter((s) => s.track === "team");

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
      {season && <Stamp tone="magenta">{`${t.season.label} ${season.name}`}</Stamp>}
      <SectionHeading as="h1" className="mt-5">
        {t.academy.title}
      </SectionHeading>
      <p className="mt-4 max-w-2xl text-xl">{t.academy.intro}</p>

      {sessions.length === 0 && <EmptyState lang={lang} title={t.home.comingTitle} />}

      {open.length > 0 && (
        <section aria-labelledby="open-track" className="mt-16">
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <h2 id="open-track" className="text-4xl font-extrabold text-indigo sm:text-5xl">
              {t.academy.openTrack}
            </h2>
            <p className="text-lg font-semibold text-ink/75">{t.academy.openTrackNote}</p>
          </div>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2">
            {open.map((s, i) => (
              <li key={s.id} className={i % 2 === 1 ? "sm:mt-10" : ""}>
                <SessionCard lang={lang} s={s} tone="light" tilt={i % 2 ? 0.8 : -0.6} />
              </li>
            ))}
          </ol>
        </section>
      )}

      {team.length > 0 && (
        <section aria-labelledby="team-track" className="mt-24">
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <h2 id="team-track" className="text-4xl font-extrabold text-indigo sm:text-5xl">
              {t.academy.teamTrack}
            </h2>
            <p className="text-lg font-semibold text-ink/75">{t.academy.teamTrackNote}</p>
          </div>
          <ol className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {team.map((s, i) => (
              <li key={s.id} className={i % 4 === 1 || i % 4 === 3 ? "lg:mt-8" : ""}>
                <SessionCard lang={lang} s={s} tone={i % 3 === 0 ? "dark" : "light"} tilt={0} />
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
