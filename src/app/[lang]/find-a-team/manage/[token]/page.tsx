import type { Metadata } from "next";
import { getDictionary, langFrom } from "@/lib/i18n";
import { hashToken } from "@/lib/rate-limit";
import { createSupabaseServiceClient } from "@/lib/supabase/admin";
import { ManageView, type ManagedPost } from "./manage-actions";


export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const t = getDictionary(await langFrom(params));
  return { title: t.findTeam.manage.title, robots: { index: false, follow: false } };
}

export default async function ManagePostPage({ params }: { params: Promise<{ lang: string; token: string }> }) {
  const lang = await langFrom(params);
  const t = getDictionary(lang);
  const { token } = await params;
  let post: ManagedPost | null = null;
  if (/^[A-Za-z0-9_-]{20,64}$/.test(token)) {
    const db = createSupabaseServiceClient();
    const { data } = await db
      .from("seeker_tokens")
      .select("seeker:team_seekers(display_name, looking_for, status, deleted_at)")
      .eq("token_hash", hashToken(token))
      .maybeSingle();
    post = (data?.seeker as unknown as ManagedPost) ?? null;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pt-10 sm:px-6 sm:pt-16">
      <h1 className="text-[clamp(2.5rem,8vw,4.5rem)] font-extrabold text-indigo">{t.findTeam.manage.title}</h1>
      <ManageView token={token} post={post} t={t.findTeam.manage} />
    </div>
  );
}
