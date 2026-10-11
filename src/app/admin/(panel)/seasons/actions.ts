"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { friendlyDbError, type ActionResult } from "@/lib/admin/errors";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { slugify } from "@/lib/slug";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const optionalDate = z
  .string()
  .trim()
  .transform((v) => v || null)
  .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), "Pick a date.");

const optionalCount = z
  .union([z.literal(""), z.null(), z.coerce.number().int("Enter a whole number.").min(0, "Can't be negative.")])
  .transform((v) => (v === "" || v === null ? null : v));

const seasonSchema = z.object({
  name: z.string().trim().min(1, "Give the season a name, e.g. 2027/28.").max(40),
  start_date: optionalDate,
  end_date: optionalDate,
});

const statsSchema = z.object({
  registered_count: optionalCount,
  attended_any_session_count: optionalCount,
  teams_formed_count: optionalCount,
  finalists_count: optionalCount,
  regionals_team_count: optionalCount,
  schools_count: optionalCount,
});

function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of error.issues) out[String(i.path[0])] ??= i.message;
  return out;
}

export async function saveSeasonStats(seasonId: string, input: Record<string, unknown>): Promise<ActionResult> {
  await requireStaff();
  const parsed = statsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Some numbers need attention.", fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("season_stats").upsert({ season_id: seasonId, ...parsed.data });
  if (error) return { ok: false, error: friendlyDbError(error) };
  revalidatePath("/", "layout");
  return { ok: true, message: "Numbers saved. The home page is updated." };
}

export async function saveSeason(seasonId: string, input: Record<string, unknown>): Promise<ActionResult> {
  await requireAdmin();
  const parsed = seasonSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Some fields need attention.", fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("seasons").update(parsed.data).eq("id", seasonId);
  if (error) return { ok: false, error: friendlyDbError(error) };
  revalidatePath("/", "layout");
  return { ok: true, message: "Season saved." };
}

export async function makeCurrent(seasonId: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("set_current_season", { target: seasonId });
  if (error) return { ok: false, error: friendlyDbError(error) };
  revalidatePath("/", "layout");
  return { ok: true, message: "The site now shows this season by default." };
}

const wizardSchema = seasonSchema.extend({
  make_current: z.boolean(),
  copy_from: z.uuid().nullable(),
  copy_committees: z.boolean(),
  copy_academy: z.boolean(),
});

/** New Season wizard: creates the season and optionally copies structure. Nothing is deleted. */
export async function createSeason(input: z.input<typeof wizardSchema>): Promise<ActionResult> {
  await requireAdmin();
  const parsed = wizardSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Some fields need attention.", fieldErrors: fieldErrors(parsed.error) };
  const w = parsed.data;
  const supabase = await createSupabaseServerClient();

  const { data: season, error } = await supabase
    .from("seasons")
    .insert({ name: w.name, slug: slugify(w.name), start_date: w.start_date, end_date: w.end_date })
    .select("id")
    .single();
  if (error) {
    return error.code === "23505"
      ? { ok: false, error: "A season with that name already exists.", fieldErrors: { name: "Already used." } }
      : { ok: false, error: friendlyDbError(error) };
  }
  await supabase.from("season_stats").insert({ season_id: season.id });

  if (w.copy_from && w.copy_committees) {
    const { data: committees } = await supabase
      .from("committees")
      .select("name, description, requirements, sort_order, status")
      .eq("season_id", w.copy_from)
      .is("deleted_at", null);
    if (committees?.length) {
      await supabase.from("committees").insert(committees.map((c) => ({ ...c, season_id: season.id })));
    }
  }

  if (w.copy_from && w.copy_academy) {
    const { data: sessions } = await supabase
      .from("academy_sessions")
      .select("track, number, title, content, deliverable, status")
      .eq("season_id", w.copy_from)
      .is("deleted_at", null);
    if (sessions?.length) {
      await supabase.from("academy_sessions").insert(sessions.map((s) => ({ ...s, season_id: season.id })));
    }
  }

  if (w.make_current) {
    const { error: rpcError } = await supabase.rpc("set_current_season", { target: season.id });
    if (rpcError) return { ok: false, error: friendlyDbError(rpcError) };
  }

  revalidatePath("/", "layout");
  return { ok: true, id: season.id, message: "Season created." };
}
