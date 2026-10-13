"use server";

import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const TYPES: EmailOtpType[] = ["invite", "recovery", "magiclink", "email"];

/** Uses the one-time link. Runs only on a tap of Continue, never on page load. */
export async function confirmLink(formData: FormData) {
  const tokenHash = String(formData.get("token_hash") ?? "");
  const type = String(formData.get("type") ?? "") as EmailOtpType;
  if (!tokenHash || !TYPES.includes(type)) redirect("/admin/login?error=link");

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  if (error) redirect("/admin/login?error=link");
  // Invited people set a password on first visit.
  redirect(type === "invite" || type === "recovery" ? "/admin/account?welcome=1" : "/admin");
}
