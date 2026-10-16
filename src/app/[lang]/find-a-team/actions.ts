"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { emailConfigured, sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { normalizeContact, parseInterests } from "@/lib/find-a-team";
import { getDictionary, isLocale, type Dictionary } from "@/lib/i18n";
import { hashToken, looksLikeBot, newToken, overLimit, visitorHash } from "@/lib/rate-limit";
import { createSupabaseServiceClient } from "@/lib/supabase/admin";
import type { ContactMethod } from "@/lib/types";

/** Messages come back in the language of the form that was submitted. */
const dictFor = (formData: FormData) => {
  const lang = formData.get("lang");
  return getDictionary(isLocale(lang) ? lang : "en").findTeam;
};
type FT = Dictionary["findTeam"];

export type JoinState = {
  ok?: boolean;
  registeredOnly?: boolean;
  manageUrl?: string;
  emailed?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
};

const makeJoinSchema = (t: FT) =>
  z.object({
  register_only: z.boolean(),
  kind: z.enum(["looking_for_team", "looking_for_members"], t.join.errors.kind).optional(),
  name: z.string().trim().min(1, t.join.errors.name).max(100, t.join.errors.tooLong),
  email: z.email(t.join.errors.email).max(200),
  school: z.string().trim().max(100, t.join.errors.tooLong),
  interests: z.string().max(400, t.join.errors.tooLong),
  looking_for: z.string().trim().max(600, t.join.errors.tooLong),
  about: z.string().trim().max(600, t.join.errors.tooLong),
  contact_method: z.enum(["relay", "linkedin", "instagram"]),
  contact_value: z.string().max(200),
  consent: z.literal(true, t.join.errors.consent),
});

export async function joinBoard(_prev: JoinState, formData: FormData): Promise<JoinState> {
  // Bots get a fake success so they don't adapt.
  if (looksLikeBot(formData)) return { ok: true, registeredOnly: true };

  const input = {
    register_only: formData.get("register_only") === "on",
    kind: formData.get("kind") || undefined,
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    school: formData.get("school") ?? "",
    interests: formData.get("interests") ?? "",
    looking_for: formData.get("looking_for") ?? "",
    about: formData.get("about") ?? "",
    contact_method: formData.get("contact_method") ?? "relay",
    contact_value: formData.get("contact_value") ?? "",
    consent: formData.get("consent") === "on",
  };
  const t = dictFor(formData);
  const parsed = makeJoinSchema(t).safeParse(input);
  const fieldErrors: Record<string, string> = {};
  if (!parsed.success) for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;

  // Board-only checks run even when other fields failed, so every problem shows at once.
  let contactValue: string | null = null;
  if (!input.register_only) {
    if (!input.kind) fieldErrors.kind ??= t.join.errors.kind;
    if (!String(input.looking_for).trim()) fieldErrors.looking_for ??= t.join.errors.lookingFor;
    const method = (["relay", "linkedin", "instagram"].includes(String(input.contact_method)) ? input.contact_method : "relay") as ContactMethod;
    const contact = normalizeContact(method, String(input.contact_value));
    if (contact.error) fieldErrors.contact_value ??= t.join.errors[contact.error];
    contactValue = contact.value;
  }
  const data = parsed.success ? parsed.data : null;
  if (!data || Object.keys(fieldErrors).length) return { error: t.join.errors.fix, fieldErrors };

  const db = createSupabaseServiceClient();
  const { data: season } = await db.from("seasons").select("id, team_board_open").eq("is_current", true).maybeSingle();
  if (!season) return { error: t.join.errors.failed };
  if (!data.register_only && !season.team_board_open) return { error: t.join.errors.closed };

  const ipHash = await visitorHash();
  if (await overLimit(db, "participants", ipHash, { perVisitor: 3, global: 120 })) return { error: t.join.errors.rateLimited };

  const { data: participant, error } = await db
    .from("participants")
    .insert({ season_id: season.id, name: data.name, email: data.email.toLowerCase(), school: data.school || null, consent: true, ip_hash: ipHash })
    .select("id")
    .single();
  if (error) {
    console.error("[find-a-team]", error);
    return { error: t.join.errors.failed };
  }
  if (data.register_only) return { ok: true, registeredOnly: true };

  const { data: seeker, error: seekerError } = await db
    .from("team_seekers")
    .insert({
      season_id: season.id,
      participant_id: participant.id,
      kind: data.kind,
      display_name: data.name,
      school: data.school || null,
      interests: parseInterests(data.interests),
      looking_for: data.looking_for,
      about: data.about || null,
      contact_method: data.contact_method,
      contact_value: contactValue,
    })
    .select("id")
    .single();
  if (seekerError) {
    console.error("[find-a-team]", seekerError);
    return { error: t.join.errors.failed };
  }

  const { token, hash } = newToken();
  await db.from("seeker_tokens").insert({ seeker_id: seeker.id, token_hash: hash });
  const manageUrl = `/find-a-team/manage/${token}`;
  const emailed = await sendEmail(
    data.email,
    "Your post on the EF Hult Prize at Zewail City team board",
    `Hi ${data.name},\n\nThanks for posting on the Find a team board. We'll review it before it goes live.\n\nUse this private link to check its status or remove it at any time:\n${env.siteUrl}${manageUrl}\n\nEF Hult Prize at Zewail City`,
  );
  return { ok: true, manageUrl, emailed };
}

export type MessageState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> };

const makeMessageSchema = (t: FT) =>
  z.object({
  name: z.string().trim().min(1, t.join.errors.name).max(100),
  email: z.email(t.join.errors.email).max(200),
  message: z.string().trim().min(10, t.message.errors.message).max(3000, t.join.errors.tooLong),
});

/** Message a board member through the club: their email is never revealed to the sender. */
export async function messageSeeker(seekerId: string, _prev: MessageState, formData: FormData): Promise<MessageState> {
  if (looksLikeBot(formData)) return { ok: true };
  const t = dictFor(formData);
  if (!z.uuid().safeParse(seekerId).success) return { error: t.join.errors.failed };

  const parsed = makeMessageSchema(t).safeParse({ name: formData.get("name"), email: formData.get("email"), message: formData.get("message") });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { error: t.join.errors.fix, fieldErrors };
  }

  const db = createSupabaseServiceClient();
  const { data: seeker } = await db
    .from("team_seekers")
    .select("id, display_name, contact_method, participant:participants(email)")
    .eq("id", seekerId)
    .eq("status", "approved")
    .is("deleted_at", null)
    .maybeSingle();
  if (!seeker || seeker.contact_method !== "relay") return { error: t.join.errors.failed };

  const ipHash = await visitorHash();
  if (await overLimit(db, "seeker_messages", ipHash, { perVisitor: 5, global: 150 })) return { error: t.message.errors.rateLimited };

  const { data: msg, error } = await db
    .from("seeker_messages")
    .insert({ seeker_id: seekerId, sender_name: parsed.data.name, sender_email: parsed.data.email, message: parsed.data.message, ip_hash: ipHash })
    .select("id")
    .single();
  if (error) {
    console.error("[find-a-team]", error);
    return { error: t.join.errors.failed };
  }

  // Forward automatically when email is set up; otherwise admins forward from the inbox.
  const to = (seeker.participant as unknown as { email: string } | null)?.email;
  if (to && emailConfigured()) {
    const sent = await sendEmail(
      to,
      `${parsed.data.name} messaged you on the Find a team board`,
      `Hi ${seeker.display_name},\n\n${parsed.data.name} sent you this message through the EF Hult Prize at Zewail City team board:\n\n${parsed.data.message}\n\nReply to this email to answer them directly (it goes to ${parsed.data.email}).`,
      { replyTo: parsed.data.email },
    );
    if (sent) await db.from("seeker_messages").update({ forwarded_at: new Date().toISOString() }).eq("id", msg.id);
  }
  return { ok: true };
}

/** Remove your own post with the private link. Optionally delete the whole registration. */
export async function withdrawPost(token: string, deleteRegistration: boolean): Promise<{ ok: boolean }> {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return { ok: false };
  const db = createSupabaseServiceClient();
  const { data: row } = await db
    .from("seeker_tokens")
    .select("seeker_id, seeker:team_seekers(participant_id)")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  if (!row) return { ok: false };

  if (deleteRegistration) {
    const participantId = (row.seeker as unknown as { participant_id: string } | null)?.participant_id;
    if (participantId) await db.from("participants").delete().eq("id", participantId); // cascades to post, token, messages
  } else {
    await db.from("team_seekers").update({ deleted_at: new Date().toISOString() }).eq("id", row.seeker_id);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
