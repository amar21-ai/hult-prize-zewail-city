"use server";

import { requireStaff } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type BadgeCounts = Record<string, number>;

/** Things waiting for the board, keyed by admin path. Shown as counters in the admin menu. */
export async function getBadgeCounts(): Promise<BadgeCounts> {
  await requireStaff();
  const supabase = await createSupabaseServerClient();
  const [messages, posts] = await Promise.all([
    supabase.from("contact_messages").select("id", { count: "exact", head: true }).is("read_at", null),
    supabase.from("team_seekers").select("id", { count: "exact", head: true }).eq("status", "pending").is("deleted_at", null),
  ]);
  return {
    "/admin/messages": messages.count ?? 0,
    "/admin/find-a-team": posts.count ?? 0,
  };
}
