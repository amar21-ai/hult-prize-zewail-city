import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { langFrom } from "@/lib/i18n";
import { EventDetail } from "@/components/site/event-detail";
import { coverOf, getEventBySlug, getPublishedEventSlugs } from "@/lib/data/public";
import { mediaUrl } from "@/lib/media";
import { createSupabasePublicClient } from "@/lib/supabase/server";

export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getPublishedEventSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const event = await getEventBySlug((await params).slug);
  if (!event) return {};
  const cover = coverOf(event);
  return {
    title: event.title,
    description: event.summary?.slice(0, 160) ?? undefined,
    openGraph: cover ? { images: [{ url: mediaUrl(cover.path)!, alt: cover.alt }] } : undefined,
  };
}

export default async function EventPage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const lang = await langFrom(params);
  const event = await getEventBySlug((await params).slug);
  if (!event) notFound();
  const { data: academy } = await createSupabasePublicClient()
    .from("academy_sessions")
    .select("title, track, number")
    .eq("event_id", event.id)
    .maybeSingle();
  return <EventDetail lang={lang} event={event} academy={academy} />;
}
