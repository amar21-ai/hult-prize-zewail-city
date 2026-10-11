"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { uniqueSlug } from "@/lib/slug";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getResource, TRASHABLE } from "./resources";
import { friendlyDbError, type ActionResult, type SaveIntent } from "./errors";
import { validateFields, validateResource, type Values } from "./validate";

export type { ActionResult, SaveIntent };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Rebuild every public page; content is small, so this stays cheap. */
function refreshSite() {
  revalidatePath("/", "layout");
}

function assertTable(table: string) {
  if (!Object.prototype.hasOwnProperty.call(TRASHABLE, table)) throw new Error("Unknown table");
}

export async function saveResource(
  key: string,
  id: string | null,
  values: Values,
  intent: SaveIntent,
): Promise<ActionResult> {
  await requireStaff();
  const resource = getResource(key);
  if (!resource) return { ok: false, error: "Unknown content type." };
  if (id && !UUID_RE.test(id)) return { ok: false, error: "Unknown item." };

  const { data, errors } = validateResource(resource, values);
  if (Object.keys(errors).length) {
    return { ok: false, error: "Some fields need attention.", fieldErrors: errors };
  }

  if (resource.hasStatus) {
    if (intent === "publish") data.status = "published";
    else if (intent === "draft") data.status = "draft";
    else if (!id) data.status = resource.defaultStatus;
  }

  // Gallery fields live in a child table, not on the row itself.
  const galleries = resource.fields.filter((f) => f.type === "gallery");
  for (const g of galleries) delete data[g.name];

  const supabase = await createSupabaseServerClient();
  let rowId = id;

  if (rowId) {
    const { error } = await supabase.from(resource.table).update(data).eq("id", rowId);
    if (error) return { ok: false, error: friendlyDbError(error) };
  } else {
    if (resource.slugFrom) data.slug = uniqueSlug(String(data[resource.slugFrom] ?? resource.singular));
    const { data: row, error } = await supabase.from(resource.table).insert(data).select("id").single();
    if (error) return { ok: false, error: friendlyDbError(error) };
    rowId = row.id as string;
  }

  let warning: string | undefined;
  for (const g of galleries) {
    if (g.type !== "gallery") continue;
    const images = validateFields([g], values).data[g.name] as GalleryRow[];
    const result = await syncGallery(supabase, g.table, g.foreignKey, rowId, images);
    if (!result.ok) return result;
    warning = result.message ?? warning;
  }

  if (intent === "publish") await stampPublishedAt(supabase, resource.table, rowId);

  refreshSite();
  return { ok: true, id: rowId, message: warning };
}

type GalleryRow = { id?: string; path: string; width: number | null; height: number | null; alt: string; caption: string };
type Client = Awaited<ReturnType<typeof createSupabaseServerClient>>;

/** Make the child photo table match the submitted list: remove, update, insert, reorder. */
async function syncGallery(
  supabase: Client,
  table: string,
  foreignKey: string,
  parentId: string,
  images: GalleryRow[],
): Promise<ActionResult> {
  const { data: existing } = await supabase.from(table).select("id, path").eq(foreignKey, parentId);
  const keep = new Set(images.map((i) => i.id).filter(Boolean));
  const dropped = (existing ?? []).filter((r) => !keep.has(r.id));
  let message: string | undefined;
  if (dropped.length) {
    const { count } = await supabase
      .from(table)
      .delete({ count: "exact" })
      .in(
        "id",
        dropped.map((d) => d.id),
      );
    if ((count ?? 0) < dropped.length) message = "Some photos weren't removed: editors can only remove photos they uploaded.";
    else await supabase.storage.from("media").remove(dropped.map((d) => d.path));
  }
  for (const [index, img] of images.entries()) {
    const values = {
      [foreignKey]: parentId,
      path: img.path,
      width: img.width,
      height: img.height,
      alt: img.alt,
      caption: img.caption || null,
      sort_order: index,
    };
    const { error } = img.id
      ? await supabase.from(table).update(values).eq("id", img.id)
      : await supabase.from(table).insert(values);
    if (error) return { ok: false, error: friendlyDbError(error) };
  }
  return { ok: true, message };
}

/** News posts get a publish date the first time they go live. */
async function stampPublishedAt(supabase: Client, table: string, id: string) {
  if (table !== "announcements") return;
  await supabase.from(table).update({ published_at: new Date().toISOString() }).eq("id", id).is("published_at", null);
}

export async function setStatus(table: string, id: string, status: "draft" | "published"): Promise<ActionResult> {
  await requireStaff();
  assertTable(table);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from(table).update({ status }).eq("id", id);
  if (error) return { ok: false, error: friendlyDbError(error) };
  if (status === "published") await stampPublishedAt(supabase, table, id);
  refreshSite();
  return { ok: true, message: status === "published" ? "Published." : "Moved back to draft." };
}

export async function trashItem(table: string, id: string): Promise<ActionResult> {
  await requireStaff();
  assertTable(table);
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from(table)
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .select("id");
  if (error) return { ok: false, error: friendlyDbError(error) };
  if (!data?.length) return { ok: false, error: "Couldn't find that item." };
  refreshSite();
  return { ok: true, message: "Moved to Trash. You can restore it for 30 days." };
}

export async function restoreItem(table: string, id: string): Promise<ActionResult> {
  await requireStaff();
  assertTable(table);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from(table).update({ deleted_at: null }).eq("id", id);
  if (error) return { ok: false, error: friendlyDbError(error) };
  refreshSite();
  return { ok: true, message: "Restored." };
}

export async function deleteForever(table: string, id: string): Promise<ActionResult> {
  await requireAdmin();
  assertTable(table);
  const supabase = await createSupabaseServerClient();

  // Collect image files first so storage doesn't keep orphans.
  const paths: string[] = [];
  if (table === "events") {
    const { data } = await supabase.from("event_images").select("path").eq("event_id", id);
    paths.push(...(data ?? []).map((r) => r.path as string));
  }
  const { data: row } = await supabase.from(table).select("*").eq("id", id).maybeSingle();
  for (const col of ["photo_path", "logo_path"]) {
    if (row?.[col]) paths.push(row[col] as string);
  }

  const { error, count } = await supabase.from(table).delete({ count: "exact" }).eq("id", id);
  if (error) return { ok: false, error: friendlyDbError(error) };
  if (!count) return { ok: false, error: "Only admins can delete permanently." };
  if (paths.length) await supabase.storage.from("media").remove(paths);
  refreshSite();
  return { ok: true, message: "Deleted permanently." };
}

const NEVER_COPY = ["id", "created_at", "updated_at", "created_by", "deleted_at", "cover_image_id"];

export async function duplicateItem(table: string, id: string): Promise<ActionResult> {
  await requireStaff();
  assertTable(table);
  const supabase = await createSupabaseServerClient();
  const { data: row, error } = await supabase.from(table).select("*").eq("id", id).single();
  if (error || !row) return { ok: false, error: "Couldn't find that item." };

  const copy: Values = { ...row };
  for (const k of NEVER_COPY) delete copy[k];
  const titleField = TRASHABLE[table].titleField;
  copy[titleField] = `${row[titleField]} (copy)`;
  if ("slug" in copy) copy.slug = uniqueSlug(String(copy[titleField]));
  if ("status" in copy) copy.status = "draft";
  if (table === "events") {
    // Photos and numbers belong to the original event; keep the structure.
    copy.attendee_count = null;
    copy.registrations_count = null;
    copy.feedback_score = null;
    copy.schools_represented = null;
  }
  if (table === "academy_sessions") {
    const { data: last } = await supabase
      .from("academy_sessions")
      .select("number")
      .eq("season_id", row.season_id)
      .eq("track", row.track)
      .is("deleted_at", null)
      .order("number", { ascending: false })
      .limit(1)
      .maybeSingle();
    copy.number = ((last?.number as number) ?? 0) + 1;
    copy.event_id = null;
  }

  const { data: created, error: insertError } = await supabase.from(table).insert(copy).select("id").single();
  if (insertError) return { ok: false, error: friendlyDbError(insertError) };

  if (table === "events") {
    const { data: people } = await supabase.from("event_people").select("person_id, role, sort_order").eq("event_id", id);
    if (people?.length) {
      await supabase.from("event_people").insert(people.map((p) => ({ ...p, event_id: created.id })));
    }
  }

  refreshSite();
  return { ok: true, id: created.id as string, message: "Copy created as a draft." };
}
