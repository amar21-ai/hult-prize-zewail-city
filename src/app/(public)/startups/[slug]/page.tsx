import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StartupDetail } from "@/components/site/startup-detail";
import { getPublishedStartupSlugs, getSeasons, getStartupBySlug } from "@/lib/data/public";
import { mediaUrl } from "@/lib/media";

export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getPublishedStartupSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = await getStartupBySlug((await params).slug);
  if (!s) return {};
  const img = s.images[0];
  return {
    title: s.name,
    description: s.tagline ?? undefined,
    openGraph: img ? { images: [{ url: mediaUrl(img.path)!, alt: img.alt }] } : undefined,
  };
}

export default async function StartupPage({ params }: { params: Promise<{ slug: string }> }) {
  const startup = await getStartupBySlug((await params).slug);
  if (!startup) notFound();
  const season = (await getSeasons()).find((s) => s.id === startup.season_id);
  return <StartupDetail startup={startup} seasonName={season?.name} />;
}
