import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "@/components/icons";
import { Notice, PageHeader } from "@/components/admin/form-controls";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Season, SeasonStats } from "@/lib/types";
import { NewSeasonWizard, SeasonDetailsForm, StatsForm } from "../season-forms";

const UUID_RE = /^[0-9a-f-]{36}$/i;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: (await params).id === "new" ? "New season" : "Season" };
}

export default async function SeasonPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const [{ id }, { created }] = await Promise.all([params, searchParams]);
  const supabase = await createSupabaseServerClient();

  if (id === "new") {
    await requireAdmin();
    const { data } = await supabase.from("seasons").select("id, name, is_current").order("name", { ascending: false });
    return (
      <div className="max-w-3xl">
        <Link href="/admin/seasons" className="mb-3 inline-flex min-h-11 items-center gap-1.5 font-semibold text-indigo">
          <ArrowLeft size={20} /> Seasons
        </Link>
        <PageHeader title="New season" intro="Set up next year without deleting anything from this one." />
        <NewSeasonWizard seasons={data ?? []} />
      </div>
    );
  }

  if (!UUID_RE.test(id)) notFound();
  const profile = await requireStaff();
  const [{ data: season }, { data: stats }] = await Promise.all([
    supabase.from("seasons").select("*").eq("id", id).maybeSingle(),
    supabase.from("season_stats").select("*").eq("season_id", id).maybeSingle(),
  ]);
  if (!season) notFound();
  const s = season as Season;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <Link href="/admin/seasons" className="mb-3 inline-flex min-h-11 items-center gap-1.5 font-semibold text-indigo">
          <ArrowLeft size={20} /> Seasons
        </Link>
        <PageHeader title={`Season ${s.name}`} intro={s.is_current ? "This is the current season." : undefined} />
        {created && <Notice>Season created. Add its numbers below whenever you have them.</Notice>}
      </div>
      <StatsForm seasonId={s.id} initial={(stats as SeasonStats | null) ?? {}} />
      {profile.role === "admin" && (
        <SeasonDetailsForm
          seasonId={s.id}
          initial={{ name: s.name, start_date: s.start_date ?? "", end_date: s.end_date ?? "" }}
        />
      )}
    </div>
  );
}
