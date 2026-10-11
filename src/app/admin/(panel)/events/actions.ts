"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { friendlyDbError, type ActionResult, type SaveIntent } from "@/lib/admin/errors";
import { requireStaff } from "@/lib/auth";
import { fromCairoLocalInput } from "@/lib/format";
import { uniqueSlug } from "@/lib/slug";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { EVENT_TYPES, PERSON_ROLES } from "@/lib/types";

const count = z
  .union([z.literal(""), z.null(), z.coerce.number().int("Enter a whole number.").min(0, "Can't be negative.").max(100000)])
  .transform((v) => (v === "" || v === null ? null : v));

const pathSchema = z.string().regex(/^events\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(webp|jpg)$/i, "Upload the photo again.");

const eventSchema = z.object({
  id: z.uuid(),
  season_id: z.uuid("Pick a season."),
  type: z.enum(EVENT_TYPES, "Pick an event type."),
  title: z.string().trim().min(1, "Give the event a title.").max(140, "Keep the title under 140 characters."),
  date: z.string().trim().min(1, "Pick the date and time."),
  location: z.string().trim().max(160).optional().default(""),
  summary: z.string().trim().max(2000, "Keep the summary under 2000 characters.").optional().default(""),
  points_covered: z.array(z.string().trim().max(300)).max(30).default([]),
  attendee_count: count,
  registrations_count: count,
  schools_represented: count,
  feedback_score: z
    .union([z.literal(""), z.null(), z.coerce.number().min(0, "Score is 0–10.").max(10, "Score is 0–10.")])
    .transform((v) => (v === "" || v === null ? null : Math.round(v * 10) / 10)),
  images: z
    .array(
      z.object({
        id: z.uuid().optional(),
        path: pathSchema,
        width: z.number().int().nullable(),
        height: z.number().int().nullable(),
        alt: z.string().trim().min(1, "Describe this photo.").max(300),
        caption: z.string().trim().max(300).optional().default(""),
        show_publicly: z.boolean(),
      }),
    )
    .max(200),
  cover_path: z.string().nullable(),
  people: z
    .array(z.object({ person_id: z.uuid(), role: z.enum(PERSON_ROLES) }))
    .max(50)
    .default([]),
});

export type EventPayload = z.input<typeof eventSchema>;

export async function saveEvent(payload: EventPayload, isNew: boolean, intent: SaveIntent): Promise<ActionResult> {
  await requireStaff();
  const parsed = eventSchema.safeParse(payload);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".");
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, error: "Some fields need attention.", fieldErrors };
  }
  const e = parsed.data;
  const date = fromCairoLocalInput(e.date);
  if (!date) return { ok: false, error: "Some fields need attention.", fieldErrors: { date: "Pick a valid date and time." } };

  const supabase = await createSupabaseServerClient();
  const row = {
    season_id: e.season_id,
    type: e.type,
    title: e.title,
    date,
    location: e.location || null,
    summary: e.summary || null,
    points_covered: e.points_covered.filter(Boolean),
    attendee_count: e.attendee_count,
    registrations_count: e.registrations_count,
    schools_represented: e.schools_represented,
    feedback_score: e.feedback_score,
    ...(intent === "publish" ? { status: "published" } : intent === "draft" ? { status: "draft" } : {}),
  };

  if (isNew) {
    const { error } = await supabase
      .from("events")
      .insert({ ...row, id: e.id, slug: uniqueSlug(e.title), status: row.status ?? "draft" });
    if (error) return { ok: false, error: friendlyDbError(error) };
  } else {
    const { error } = await supabase.from("events").update(row).eq("id", e.id);
    if (error) return { ok: false, error: friendlyDbError(error) };
  }

  // Photos: remove dropped ones, upsert the rest in the new order.
  const { data: existing } = await supabase.from("event_images").select("id, path").eq("event_id", e.id);
  const keepIds = new Set(e.images.map((i) => i.id).filter(Boolean));
  const dropped = (existing ?? []).filter((r) => !keepIds.has(r.id));
  let warning: string | undefined;
  if (dropped.length) {
    const { count: removed } = await supabase
      .from("event_images")
      .delete({ count: "exact" })
      .in(
        "id",
        dropped.map((d) => d.id),
      );
    if ((removed ?? 0) < dropped.length) warning = "Some photos weren't removed: editors can only remove photos they uploaded.";
    else await supabase.storage.from("media").remove(dropped.map((d) => d.path));
  }

  let coverId: string | null = null;
  for (const [index, img] of e.images.entries()) {
    const values = {
      event_id: e.id,
      path: img.path,
      width: img.width,
      height: img.height,
      alt: img.alt,
      caption: img.caption || null,
      show_publicly: img.show_publicly,
      sort_order: index,
    };
    const res = img.id
      ? await supabase.from("event_images").update(values).eq("id", img.id).select("id").single()
      : await supabase.from("event_images").insert(values).select("id").single();
    if (res.error) return { ok: false, error: friendlyDbError(res.error) };
    if (img.path === e.cover_path) coverId = res.data.id;
  }
  await supabase.from("events").update({ cover_image_id: coverId }).eq("id", e.id);

  // Speakers and other people.
  await supabase.from("event_people").delete().eq("event_id", e.id);
  const seen = new Set<string>();
  const people = e.people
    .filter((p) => !seen.has(`${p.person_id}:${p.role}`) && seen.add(`${p.person_id}:${p.role}`))
    .map((p, i) => ({ event_id: e.id, person_id: p.person_id, role: p.role, sort_order: i }));
  if (people.length) {
    const { error } = await supabase.from("event_people").insert(people);
    if (error) return { ok: false, error: friendlyDbError(error) };
  }

  revalidatePath("/", "layout");
  return { ok: true, id: e.id, message: warning };
}

const newPersonSchema = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(120),
  headline: z.string().trim().max(160).optional().default(""),
});

/** Create a person from inside the event form. */
export async function createPersonInline(
  input: z.input<typeof newPersonSchema>,
): Promise<{ ok: true; person: { id: string; name: string; headline: string | null } } | { ok: false; error: string }> {
  await requireStaff();
  const parsed = newPersonSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("people")
    .insert({
      name: parsed.data.name,
      headline: parsed.data.headline || null,
      slug: uniqueSlug(parsed.data.name),
      status: "published",
    })
    .select("id, name, headline")
    .single();
  if (error) return { ok: false, error: friendlyDbError(error) };
  revalidatePath("/", "layout");
  return { ok: true, person: data };
}
