import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { langFrom } from "@/lib/i18n";
import { NewsArticle } from "@/components/site/news-article";
import { getAnnouncementBySlug, getAnnouncementSlugs } from "@/lib/data/public";
import { excerpt } from "@/lib/text";

export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getAnnouncementSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const post = await getAnnouncementBySlug((await params).slug);
  return post ? { title: post.title, description: post.body ? excerpt(post.body, 160) : undefined } : {};
}

export default async function NewsPostPage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const lang = await langFrom(params);
  const post = await getAnnouncementBySlug((await params).slug);
  if (!post) notFound();
  return <NewsArticle lang={lang} post={post} />;
}
