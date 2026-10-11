import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompetitionView } from "@/components/site/competition-view";
import { getCompetition, getSeasons } from "@/lib/data/public";
import { getDictionary, langFrom } from "@/lib/i18n";


export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getSeasons()).filter((s) => s.competition_published).map((s) => ({ season: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; season: string }> }): Promise<Metadata> {
  const t = getDictionary(await langFrom(params));
  const { season: slug } = await params;
  const season = (await getSeasons()).find((s) => s.slug === slug);
  return season ? { title: `${t.competition.title} ${season.name}` } : {};
}

export default async function SeasonCompetitionPage({ params }: { params: Promise<{ lang: string; season: string }> }) {
  const lang = await langFrom(params);
  const { season: slug } = await params;
  const seasons = (await getSeasons()).filter((s) => s.competition_published);
  const season = seasons.find((s) => s.slug === slug);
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
