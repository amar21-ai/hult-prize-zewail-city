import type { Metadata } from "next";
import { EmptyState } from "@/components/site/empty-state";
import { SectionHeading } from "@/components/site/section-heading";
import { TeamGroups } from "@/components/site/team-groups";
import { Stamp } from "@/components/ui/stamp";
import { getCurrentSeason, getTeam } from "@/lib/data/public";
import { getDictionary, langFrom } from "@/lib/i18n";


export const revalidate = 3600;
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const t = getDictionary(await langFrom(params));
  return { title: t.team.title, description: t.team.intro };
}

export default async function TeamPage({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await langFrom(params);
  const t = getDictionary(lang);
  const season = await getCurrentSeason();
  const groups = season ? await getTeam(season.id) : [];
  const hasMembers = groups.some((g) => g.members.length > 0);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
      {season && <Stamp tone="magenta">{`${t.season.label} ${season.name}`}</Stamp>}
      <SectionHeading as="h1" className="mt-5">
        {t.team.title}
      </SectionHeading>
      <p className="mt-4 mb-14 max-w-2xl text-xl">{t.team.intro}</p>
      {hasMembers ? <TeamGroups lang={lang} groups={groups} /> : <EmptyState lang={lang} title={t.team.empty} />}
    </div>
  );
}
