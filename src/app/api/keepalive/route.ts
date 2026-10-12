import { NextResponse } from "next/server";
import { createSupabasePublicClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Called once a day by Vercel Cron (see vercel.json). Free Supabase projects
 * pause after a week without database activity; one tiny read prevents that.
 * When CRON_SECRET is set in Vercel, only Vercel's scheduler can call it.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const { error } = await createSupabasePublicClient().from("seasons").select("id").limit(1);
  if (error) return NextResponse.json({ ok: false }, { status: 502 });
  return NextResponse.json({ ok: true });
}
