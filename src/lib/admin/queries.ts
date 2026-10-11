import "server-only";
import type { Option } from "@/lib/admin/resources";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Season } from "@/lib/types";

/** Seasons for selectors, current first. */
export async function getAdminSeasons(): Promise<Season[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("seasons").select("*").order("is_current", { ascending: false }).order("name", { ascending: false });
  return (data ?? []) as Season[];
}

/** The season picked in ?season=, or the current one. */
export async function resolveSeason(slug?: string) {
  const seasons = await getAdminSeasons();
  const season = seasons.find((s) => s.slug === slug) ?? seasons.find((s) => s.is_current) ?? seasons[0] ?? null;
  return { seasons, season };
}

/** Options for relation fields, scoped to a season where that makes sense. */
export async function getRelationOptions(seasonId: string | null): Promise<Record<string, Option[]>> {
  const supabase = await createSupabaseServerClient();
  const seasons = await getAdminSeasons();
  let committees: Option[] = [];
  let events: Option[] = [];
  if (seasonId) {
    const [{ data: c }, { data: e }] = await Promise.all([
      supabase.from("committees").select("id, name").eq("season_id", seasonId).is("deleted_at", null).order("sort_order"),
      supabase.from("events").select("id, title, date").eq("season_id", seasonId).is("deleted_at", null).order("date", { ascending: false }),
    ]);
    committees = (c ?? []).map((r) => ({ value: r.id, label: r.name }));
    events = (e ?? []).map((r) => ({
      value: r.id,
      label: r.date ? `${r.title} (${new Date(r.date).toLocaleDateString("en-GB")})` : r.title,
    }));
  }
  return {
    seasons: seasons.map((s) => ({ value: s.id, label: s.is_current ? `${s.name} (current)` : s.name })),
    committees,
    events,
  };
}
