import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageBlocks } from "@/components/site/page-blocks";
import { SectionHeading } from "@/components/site/section-heading";
import { getPage } from "@/lib/data/public";
import { getDictionary, langFrom } from "@/lib/i18n";

const SLUG = "about-the-competition";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const t = getDictionary(await langFrom(params));
  const page = await getPage(SLUG);
  return { title: page?.title ?? t.about.fallbackTitle, description: page?.blocks[0]?.body?.slice(0, 160) };
}

export default async function AboutPage() {
  const page = await getPage(SLUG);
  if (!page || page.blocks.length === 0) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
      <SectionHeading as="h1" className="mb-14 max-w-5xl">
        {page.title}
      </SectionHeading>
      <PageBlocks blocks={page.blocks} />
    </div>
  );
}
