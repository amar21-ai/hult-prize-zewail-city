"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { friendlyDbError, type ActionResult } from "@/lib/admin/errors";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { SOCIAL_NETWORKS } from "@/lib/social";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters.`)
    .transform((v) => v || null);

const schema = z.object({
  hero_title: optionalText(120),
  hero_subtitle: optionalText(300),
  footer_text: optionalText(300),
  contact_email: z
    .string()
    .trim()
    .transform((v) => v || null)
    .refine((v) => v === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email address."),
  social: z.record(
    z.string(),
    z
      .string()
      .trim()
      .refine((v) => v === "" || /^https:\/\/\S+\.\S+/.test(v), "Use a full link starting with https://"),
  ),
});

export async function saveSettings(input: z.input<typeof schema>): Promise<ActionResult> {
  await requireAdmin();
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[i.path.join(".")] ??= i.message;
    return { ok: false, error: "Some fields need attention.", fieldErrors };
  }
  const { social, ...rest } = parsed.data;
  const social_links = SOCIAL_NETWORKS.filter((n) => social[n]).map((network) => ({ network, url: social[network] }));
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("site_settings").upsert({ id: 1, ...rest, social_links });
  if (error) return { ok: false, error: friendlyDbError(error) };
  revalidatePath("/", "layout");
  return { ok: true, message: "Settings saved." };
}
