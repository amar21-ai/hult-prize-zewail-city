import { notFound } from "next/navigation";
import { EventDetail } from "@/components/site/event-detail";
import { getEventById } from "@/lib/data/public";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EventPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const event = await getEventById(id, supabase);
  if (!event) notFound();
  // Show the page exactly as visitors would see it: only photos marked public.
  const publicView = { ...event, images: event.images.filter((i) => i.show_publicly), people: event.people.filter((p) => p.person.status === "published") };
  const { data: academy } = await supabase.from("academy_sessions").select("title, track, number").eq("event_id", id).maybeSingle();
  return <EventDetail event={publicView} academy={academy} />;
}
