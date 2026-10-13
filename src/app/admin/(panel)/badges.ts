"use server";

import { requireStaff } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type BadgeCounts = Record<string, number>;

/** Things waiting for the board, keyed by admin path. Shown as counters in the admin menu. */
export async function getBadgeCounts(): Promise<BadgeCounts> {
  await requireStaff();
  const supabase = await createSupabaseServerClient();
  const [messages, posts, registrations] = await Promise.all([
    supabase.from("contact_messages").select("id", { count: "exact", head: true }).is("read_at", null),
    supabase.from("team_seekers").select("id", { count: "exact", head: true }).eq("status", "pending").is("deleted_at", null),
    // Registrations nobody has looked at yet, including people who only registered (no post to review).
    supabase.from("participants").select("id", { count: "exact", head: true }).is("seen_at", null),
  ]);
  return {
    "/admin/messages": messages.count ?? 0,
    "/admin/find-a-team": (posts.count ?? 0) + (registrations.count ?? 0),
  };
}
