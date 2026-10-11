import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompetitionView } from "@/components/site/competition-view";
import { getCompetition, getSeasons } from "@/lib/data/public";
import { getDictionary, langFrom } from "@/lib/i18n";


export const revalidate = 3600;
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const t = getDictionary(await langFrom(params));
  return { title: t.competition.title, description: t.competition.intro };
}

/** Current season's competition if published, else the latest published one. Hidden otherwise. */
export default async function CompetitionPage({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await langFrom(params);
  const seasons = (await getSeasons()).filter((s) => s.competition_published);
  const season = seasons.find((s) => s.is_current) ?? seasons[0];
  if (!season) notFound();
  const competition = await getCompetition(season);
  if (!competition) notFound();
  return (
    <CompetitionView
      lang={lang}
      competition={competition}
      otherSeasons={seasons.filter((s) => s.id !== season.id).map((s) => ({ slug: s.slug, name: s.name }))}
    />
  );
}
