"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function markRead(id: string, read: boolean) {
  await requireStaff();
  const supabase = await createSupabaseServerClient();
  await supabase.from("contact_messages").update({ read_at: read ? new Date().toISOString() : null }).eq("id", id);
  revalidatePath("/admin/messages");
}

export async function deleteMessage(id: string) {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  await supabase.from("contact_messages").delete().eq("id", id);
  revalidatePath("/admin/messages");
}
