import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Landing point for magic links, invites and password-reset emails.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const supabase = await createSupabaseServerClient();

  // One-time links (invites, new sign-in links) go to a page with a Continue
  // button, so link previews in WhatsApp or email can't use them up.
  if (tokenHash && type) {
    const confirm = new URL("/admin/auth/confirm", origin);
    confirm.searchParams.set("token_hash", tokenHash);
    confirm.searchParams.set("type", type);
    return NextResponse.redirect(confirm);
  }

  const ok = Boolean(code) && !(await supabase.auth.exchangeCodeForSession(code!)).error;

  // Invited people set a password on first visit.
  const destination = type === "invite" || type === "recovery" ? "/admin/account?welcome=1" : "/admin";
  return NextResponse.redirect(new URL(ok ? destination : "/admin/login?error=link", origin));
}
