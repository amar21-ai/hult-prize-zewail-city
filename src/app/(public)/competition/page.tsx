import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompetitionView } from "@/components/site/competition-view";
import { getCompetition, getSeasons } from "@/lib/data/public";
import { getDictionary } from "@/lib/i18n";

const t = getDictionary();

export const revalidate = 3600;
export const metadata: Metadata = { title: t.competition.title, description: t.competition.intro };

/** Current season's competition if published, else the latest published one. Hidden otherwise. */
export default async function CompetitionPage() {
  const seasons = (await getSeasons()).filter((s) => s.competition_published);
  const season = seasons.find((s) => s.is_current) ?? seasons[0];
  if (!season) notFound();
  const competition = await getCompetition(season);
  if (!competition) notFound();
  return (
    <CompetitionView
      competition={competition}
      otherSeasons={seasons.filter((s) => s.id !== season.id).map((s) => ({ slug: s.slug, name: s.name }))}
    />
  );
}
