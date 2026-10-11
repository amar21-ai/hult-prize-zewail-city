import { existsSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

/** Load .env.local into process.env (Playwright doesn't do this itself). */
export function loadEnv() {
  if (!existsSync(".env.local")) return;
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const i = line.indexOf("=");
    if (i < 1 || line.startsWith("#")) continue;
    const key = line.slice(0, i).trim();
    process.env[key] ??= line.slice(i + 1).trim();
  }
}

loadEnv();

export const service = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

// Test accounts are created before the run and deleted after it.
export const E2E = {
  admin: { email: "e2e-admin@hult-zc.test", password: "e2e-Admin-password-1", name: "E2E Admin" },
  editor: { email: "e2e-editor@hult-zc.test", password: "e2e-Editor-password-1", name: "E2E Editor" },
  prefix: "E2E ",
};
