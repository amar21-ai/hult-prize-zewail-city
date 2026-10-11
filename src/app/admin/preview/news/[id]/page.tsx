import { notFound } from "next/navigation";
import { NewsArticle } from "@/components/site/news-article";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Announcement } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function NewsPreview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("announcements").select("id, title, slug, body, published_at, created_at").eq("id", id).maybeSingle();
  if (!data) notFound();
  return <NewsArticle post={data as Announcement} />;
}
