import type { Metadata } from "next";
import { EmptyState } from "@/components/site/empty-state";
import { SectionHeading } from "@/components/site/section-heading";
import { SponsorLogo } from "@/components/site/sponsor-logo";
import { getCurrentSeason, getSponsors } from "@/lib/data/public";
import { getDictionary, langFrom } from "@/lib/i18n";
import type { Sponsor } from "@/lib/types";


export const revalidate = 3600;
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const t = getDictionary(await langFrom(params));
  return { title: t.sponsors.title, description: t.sponsors.intro };
}

export default async function SponsorsPage({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await langFrom(params);
  const t = getDictionary(lang);
  const season = await getCurrentSeason();
  const sponsors = season ? await getSponsors(season.id) : [];

  // Group by tier, keeping the order admins set (first sponsor of each tier decides the tier's position).
  const tiers: { tier: string | null; items: Sponsor[] }[] = [];
  for (const s of sponsors) {
    const key = s.tier?.trim() || null;
    const group = tiers.find((g) => g.tier === key);
    if (group) group.items.push(s);
    else tiers.push({ tier: key, items: [s] });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
      <SectionHeading as="h1">{t.sponsors.title}</SectionHeading>
      <p className="mt-4 mb-12 max-w-2xl text-xl">{t.sponsors.intro}</p>
      {tiers.length === 0 ? (
        <EmptyState lang={lang} title={t.sponsors.empty} />
      ) : (
        <div className="space-y-16">
          {tiers.map((g, gi) => (
            <section key={g.tier ?? "general"} aria-label={g.tier ?? t.sponsors.others}>
              {(tiers.length > 1 || g.tier) && <h2 className="mb-6 text-3xl font-extrabold text-indigo sm:text-4xl">{g.tier ?? t.sponsors.others}</h2>}
              <ul className={`grid gap-5 ${gi === 0 ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"}`}>
                {g.items.map((s) => (
                  <li key={s.id}>
                    <SponsorLogo sponsor={s} size={gi === 0 ? "lg" : "md"} />
                    {gi === 0 && <p className="mt-2 font-bold">{s.name}</p>}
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
