import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { SectionHeading } from "@/components/site/section-heading";
import { getEvents, getSeasons } from "@/lib/data/public";
import { getDictionary, localePath, langFrom } from "@/lib/i18n";


export const revalidate = 3600;
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const t = getDictionary(await langFrom(params));
  return { title: t.seasons.title, description: t.seasons.intro };
}

export default async function SeasonsPage({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await langFrom(params);
  const t = getDictionary(lang);
  const [seasons, events] = await Promise.all([getSeasons(), getEvents()]);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
      <SectionHeading as="h1">{t.seasons.title}</SectionHeading>
      <p className="mt-4 mb-12 max-w-2xl text-xl">{t.seasons.intro}</p>
      <ul className="space-y-5">
        {seasons.map((s, i) => {
          const count = events.filter((e) => e.season_id === s.id).length;
          return (
            <li key={s.id} style={{ marginInlineStart: `${(i % 3) * 4}%` }}>
              <Link
                href={localePath(lang, `/seasons/${s.slug}`)}
                className={`sticker group flex flex-wrap items-end justify-between gap-4 p-6 transition-transform hover:-translate-y-1 sm:p-8 ${
                  s.is_current ? "bg-magenta text-white" : "bg-white"
                }`}
              >
                <span>
                  {s.is_current && <span className="stamp mb-3 text-white">{t.seasons.current}</span>}
                  <span className={`block font-display text-6xl leading-none font-extrabold sm:text-8xl ${s.is_current ? "" : "text-indigo"}`}>
                    {s.name}
                  </span>
                </span>
                <span className="flex items-center gap-2 text-lg font-bold">
                  {count} {t.seasons.events} <ArrowRight />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
