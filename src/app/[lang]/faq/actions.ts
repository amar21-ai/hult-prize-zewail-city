"use server";

import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { getDictionary, isLocale, type Dictionary } from "@/lib/i18n";
import { looksLikeBot, overLimit, visitorHash } from "@/lib/rate-limit";
import { createSupabaseServiceClient } from "@/lib/supabase/admin";

/** Messages come back in the language of the form that was submitted. */
const dictFor = (formData: FormData) => {
  const lang = formData.get("lang");
  return getDictionary(isLocale(lang) ? lang : "en");
};

export type ContactState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> };

const makeSchema = (t: Dictionary) =>
  z.object({
  name: z.string().trim().min(1, t.contact.errors.name).max(100),
  email: z.email(t.contact.errors.email).max(200),
  subject: z.string().trim().max(150).optional().default(""),
  message: z.string().trim().min(10, t.contact.errors.message).max(5000, t.contact.errors.tooLong),
});

export async function sendContactMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const t = dictFor(formData);
  const schema = makeSchema(t);
  // Bots get a fake success so they don't adapt.
  if (looksLikeBot(formData)) return { ok: true };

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

  const ipHash = await visitorHash();
  const db = createSupabaseServiceClient();
  if (await overLimit(db, "contact_messages", ipHash, { perVisitor: 3, global: 60 })) {
    return { error: t.contact.errors.rateLimited };
  }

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
      { replyTo: parsed.data.email },
    );
  }
  return { ok: true };
}
