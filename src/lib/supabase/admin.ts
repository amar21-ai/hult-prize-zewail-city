import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/**
 * Service-role client. Bypasses RLS: use only after checking the caller is an
 * admin, or for trusted server work (contact form insert, invites, export).
 */
export function createSupabaseServiceClient() {
  // Trimmed: a pasted key with a stray space fails with "requires a valid Bearer token".
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  return createClient(env.supabaseUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
