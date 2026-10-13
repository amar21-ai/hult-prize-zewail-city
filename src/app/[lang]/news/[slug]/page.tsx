import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { langFrom } from "@/lib/i18n";
import { inLang } from "@/lib/i18n/content";
import { NewsArticle } from "@/components/site/news-article";
import { getAnnouncementBySlug, getAnnouncementSlugs } from "@/lib/data/public";
import { mediaUrl } from "@/lib/media";
import { excerpt } from "@/lib/text";

export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getAnnouncementSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const { lang, slug } = await params;
  const found = await getAnnouncementBySlug(slug);
  if (!found) return {};
  const post = inLang(lang === "ar" ? "ar" : "en", found);
  const description = post.body ? excerpt(post.body, 160) : undefined;
  // Shared links (WhatsApp, LinkedIn…) preview the post's poster when it has one.
  const cover = mediaUrl(post.cover_path);
  const images = cover ? [{ url: cover, alt: post.cover_alt ?? post.title }] : undefined;
  return {
    title: post.title,
    description,
    openGraph: { title: post.title, description, type: "article", ...(images && { images }) },
    twitter: { card: cover ? "summary_large_image" : "summary", ...(images && { images }) },
  };
}

export default async function NewsPostPage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const lang = await langFrom(params);
  const post = await getAnnouncementBySlug((await params).slug);
  if (!post) notFound();
  return <NewsArticle lang={lang} post={inLang(lang, post)} />;
}
