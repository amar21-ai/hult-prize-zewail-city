"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { getDictionary } from "@/lib/i18n";
import { createSupabaseServiceClient } from "@/lib/supabase/admin";

const t = getDictionary();

export type ContactState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> };

const PER_IP_PER_HOUR = 3;
const GLOBAL_PER_HOUR = 60;
const MIN_FILL_MS = 2500; // humans don't fill a form in under 2.5s

const schema = z.object({
  name: z.string().trim().min(1, t.contact.errors.name).max(100),
  email: z.email(t.contact.errors.email).max(200),
  subject: z.string().trim().max(150).optional().default(""),
  message: z.string().trim().min(10, t.contact.errors.message).max(5000, t.contact.errors.tooLong),
});

function hashIp(ip: string) {
  const salt = process.env.RATE_LIMIT_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "hult-zc";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

export async function sendContactMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  // Honeypot: real people never see or fill this field. Pretend success so bots don't adapt.
  if (String(formData.get("website") ?? "").trim() !== "") return { ok: true };
  const startedAt = Number(formData.get("started_at"));
  if (Number.isFinite(startedAt) && Date.now() - startedAt < MIN_FILL_MS) return { ok: true };

  const parsed = schema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    subject: formData.get("subject") ?? "",
    message: formData.get("message"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { error: t.contact.errors.fix, fieldErrors };
  }

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  const ipHash = hashIp(ip);
  const db = createSupabaseServiceClient();
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

  const [{ count: mine }, { count: all }] = await Promise.all([
    db.from("contact_messages").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", hourAgo),
    db.from("contact_messages").select("id", { count: "exact", head: true }).gte("created_at", hourAgo),
  ]);
  if ((mine ?? 0) >= PER_IP_PER_HOUR || (all ?? 0) >= GLOBAL_PER_HOUR) return { error: t.contact.errors.rateLimited };

  const { error } = await db.from("contact_messages").insert({ ...parsed.data, subject: parsed.data.subject || null, ip_hash: ipHash });
  if (error) {
    console.error("[contact]", error);
    return { error: t.contact.errors.failed };
  }

  const notify = process.env.CONTACT_NOTIFY_EMAIL;
  if (notify) {
    await sendEmail(
      notify,
      `New message on the website: ${parsed.data.subject || parsed.data.name}`,
      `From: ${parsed.data.name} <${parsed.data.email}>\n\n${parsed.data.message}\n\nReply from your email, or read it in the admin under Messages.`,
    );
  }
  return { ok: true };
}
