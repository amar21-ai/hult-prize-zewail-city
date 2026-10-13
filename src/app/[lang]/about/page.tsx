import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AboutHero, AboutJourney, AboutNumbers, AboutQuote } from "@/components/site/about-extras";
import { PageBlocks } from "@/components/site/page-blocks";
import { SectionHeading } from "@/components/site/section-heading";
import { getPage } from "@/lib/data/public";
import { getDictionary, langFrom, type Locale } from "@/lib/i18n";
import { inLang } from "@/lib/i18n/content";

const SLUG = "about-the-competition";

/** The page in the visitor's language (Arabic where translated), without empty sections. */
async function getAbout(lang: Locale) {
  const page = await getPage(SLUG);
  if (!page) return null;
  const blocks = page.blocks.map((b) => inLang(lang, b)).filter((b) => b.heading?.trim() || b.body?.trim());
  return { title: inLang(lang, page).title, blocks };
}

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const lang = await langFrom(params);
  const t = getDictionary(lang);
  const page = await getAbout(lang);
  return { title: page?.title ?? t.about.fallbackTitle, description: page?.blocks[0]?.body?.slice(0, 160) };
}

/**
 * Admin-edited sections, with the fixed graphics woven in: numbers up top,
 * the five-round journey after the first section, the founder quote last.
 */
export default async function AboutPage({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await langFrom(params);
  const page = await getAbout(lang);
  if (!page || page.blocks.length === 0) notFound();
  const [first, ...rest] = page.blocks;

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 pt-10 sm:space-y-24 sm:px-6 sm:pt-16">
      <SectionHeading as="h1" className="max-w-5xl">
        {page.title}
      </SectionHeading>
      <AboutHero lang={lang} />
      <AboutNumbers lang={lang} />
      <PageBlocks blocks={[first]} />
      <AboutJourney lang={lang} />
      {rest.length > 0 && <PageBlocks blocks={rest} offset={1} />}
      <AboutQuote lang={lang} />
    </div>
  );
}
