import type { Metadata } from "next";
import { EmptyState } from "@/components/site/empty-state";
import { SectionHeading } from "@/components/site/section-heading";
import { StartupCard } from "@/components/site/startup-card";
import { getSeasons, getStartups } from "@/lib/data/public";
import { getDictionary, langFrom } from "@/lib/i18n";


export const revalidate = 3600;
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const t = getDictionary(await langFrom(params));
  return { title: t.startups.title, description: t.startups.intro };
}

export default async function StartupsPage({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await langFrom(params);
  const t = getDictionary(lang);
  const [startups, seasons] = await Promise.all([getStartups(), getSeasons()]);
  // Current season first, then the archive, each with its own heading.
  const ordered = [...seasons].sort((a, b) => Number(b.is_current) - Number(a.is_current));
  const groups = ordered.map((s) => ({ season: s, items: startups.filter((x) => x.season_id === s.id) })).filter((g) => g.items.length);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
      <SectionHeading as="h1">{t.startups.title}</SectionHeading>
      <p className="mt-4 mb-12 max-w-2xl text-xl">{t.startups.intro}</p>
      {groups.length === 0 ? (
        <EmptyState lang={lang} title={t.startups.empty} />
      ) : (
        <div className="space-y-20">
          {groups.map(({ season, items }) => (
            <section key={season.id} aria-labelledby={`s-${season.slug}`}>
              {groups.length > 1 && (
                <h2 id={`s-${season.slug}`} className="mb-6 font-display text-3xl font-extrabold text-indigo">
                  {t.season.label} {season.name}
                </h2>
              )}
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((s, i) => (
                  <li key={s.id} className={i % 3 === 1 ? "lg:mt-10" : ""}>
                    <StartupCard lang={lang} startup={s} index={i} headingLevel={groups.length > 1 ? "h3" : "h2"} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
