"use server";

import { revalidatePath } from "next/cache";
import { friendlyDbError, type ActionResult } from "@/lib/admin/errors";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f-]{36}$/i;

export async function moderatePost(id: string, status: "approved" | "rejected" | "pending", note?: string): Promise<ActionResult> {
  const profile = await requireStaff();
  if (!UUID_RE.test(id)) return { ok: false, error: "Unknown post." };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("team_seekers")
    .update({ status, review_note: note?.trim().slice(0, 300) || null, reviewed_by: profile.id, reviewed_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false, error: friendlyDbError(error) };
  revalidatePath("/", "layout");
  revalidatePath("/admin/find-a-team");
  return { ok: true, message: status === "approved" ? "Approved. It's on the board." : status === "rejected" ? "Removed from the board." : "Moved back to review." };
}

export async function setBoardOpen(seasonId: string, open: boolean): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("seasons").update({ team_board_open: open }).eq("id", seasonId);
  if (error) return { ok: false, error: friendlyDbError(error) };
  revalidatePath("/", "layout");
  return { ok: true, message: open ? "The board is open for new posts." : "The board is closed for new posts." };
}

export async function markForwarded(id: string, forwarded: boolean): Promise<ActionResult> {
  await requireStaff();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("seeker_messages").update({ forwarded_at: forwarded ? new Date().toISOString() : null }).eq("id", id);
  if (error) return { ok: false, error: friendlyDbError(error) };
  revalidatePath("/admin/find-a-team");
  return { ok: true };
}

/** Opening the Registrations tab clears the "new" counter for everyone on the board. */
export async function markRegistrationsSeen(): Promise<void> {
  await requireStaff();
  const supabase = await createSupabaseServerClient();
  await supabase.rpc("mark_registrations_seen");
}
