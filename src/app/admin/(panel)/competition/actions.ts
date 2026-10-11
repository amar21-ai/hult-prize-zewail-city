"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { friendlyDbError, type ActionResult } from "@/lib/admin/errors";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const rowSchema = z.object({
  id: z.uuid().optional(),
  startup_id: z.uuid("Pick a startup."),
  placement: z
    .union([z.literal(""), z.null(), z.coerce.number().int("Whole number.").min(1, "1 or more.").max(100)])
    .transform((v) => (v === "" || v === null ? null : v)),
  award: z.string().trim().max(120).optional().default(""),
  judges_note: z.string().trim().max(1000).optional().default(""),
});

export async function saveResults(eventId: string, rows: z.input<typeof rowSchema>[]): Promise<ActionResult> {
  await requireStaff();
  if (!z.uuid().safeParse(eventId).success) return { ok: false, error: "Pick the competition event first." };
  const parsed = z.array(rowSchema).max(100).safeParse(rows);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[i.path.join(".")] ??= i.message;
    return { ok: false, error: "Some rows need attention.", fieldErrors };
  }
  const ids = parsed.data.map((r) => r.startup_id);
  if (new Set(ids).size !== ids.length) return { ok: false, error: "Each startup can only appear once." };

  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase.from("competition_results").select("id").eq("event_id", eventId);
  const keep = new Set(parsed.data.map((r) => r.id).filter(Boolean));
  const dropped = (existing ?? []).filter((r) => !keep.has(r.id)).map((r) => r.id);
  if (dropped.length) {
    const { count } = await supabase.from("competition_results").delete({ count: "exact" }).in("id", dropped);
    if ((count ?? 0) < dropped.length) return { ok: false, error: "Editors can only remove results they added. Ask an admin." };
  }

  for (const r of parsed.data) {
    const values = {
      event_id: eventId,
      startup_id: r.startup_id,
      placement: r.placement,
      award: r.award || null,
      judges_note: r.judges_note || null,
    };
    const { error } = r.id
      ? await supabase.from("competition_results").update(values).eq("id", r.id)
      : await supabase.from("competition_results").insert(values);
    if (error) return { ok: false, error: friendlyDbError(error) };
  }

  revalidatePath("/", "layout");
  return { ok: true, message: "Results saved." };
}

export async function setCompetitionPublished(seasonId: string, published: boolean): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("seasons").update({ competition_published: published }).eq("id", seasonId);
  if (error) return { ok: false, error: friendlyDbError(error) };
  revalidatePath("/", "layout");
  return { ok: true, message: published ? "The Competition section is now public." : "The Competition section is hidden." };
}
