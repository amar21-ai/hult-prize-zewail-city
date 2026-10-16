"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { friendlyDbError } from "@/lib/admin/errors";
import { requireAdmin, type StaffProfile } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { createSupabaseServiceClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type InviteResult =
  | { ok: true; link: string; emailed: boolean; message: string }
  | { ok: false; error: string };

function callbackLink(tokenHash: string, type: "invite" | "recovery") {
  const url = new URL("/admin/auth/confirm", env.siteUrl);
  url.searchParams.set("token_hash", tokenHash);
  url.searchParams.set("type", type);
  return url.toString();
}

async function logAction(actor: StaffProfile, action: string, label: string) {
  const service = createSupabaseServiceClient();
  await service.from("audit_log").insert({
    actor_id: actor.id,
    actor_name: actor.display_name ?? actor.email,
    action,
    table_name: "profiles",
    record_label: label,
  });
}

const inviteSchema = z.object({
  email: z.email("Enter a valid email address.").transform((e) => e.toLowerCase()),
  display_name: z.string().trim().min(1, "Enter their name.").max(80),
  role: z.enum(["admin", "editor"]),
});

export async function inviteUser(input: z.input<typeof inviteSchema>): Promise<InviteResult> {
  const actor = await requireAdmin();
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { email, display_name, role } = parsed.data;
  const service = createSupabaseServiceClient();

  const { data, error } = await service.auth.admin.generateLink({
    type: "invite",
    email,
    options: { data: { display_name } },
  });
  if (error) {
    return {
      ok: false,
      error: /already|registered|exists/i.test(error.message)
        ? "That email already has an account. Use “New sign-in link” on their row instead."
        : error.message,
    };
  }

  // Set the role explicitly. The signup trigger can't rely on invited_at:
  // Supabase fills it in after the user row is inserted, so the trigger sees null.
  const { error: roleError } = await service.from("profiles").update({ role, display_name }).eq("id", data.user.id);
  if (roleError) return { ok: false, error: friendlyDbError(roleError) };

  const link = callbackLink(data.properties.hashed_token, "invite");
  const emailed = await sendEmail(
    email,
    "You're invited to the EF Hult Prize at Zewail City admin",
    `Hi ${display_name},\n\nYou've been added as ${role === "admin" ? "an admin" : "an editor"} of the EF Hult Prize at Zewail City website.\n\nOpen this link to sign in and set your password (it works once and expires soon):\n${link}\n\nAfter that, sign in at ${env.siteUrl}/admin/login`,
  );
  await logAction(actor, "invite", `${display_name} <${email}> as ${role}`);
  revalidatePath("/admin/users");
  return {
    ok: true,
    link,
    emailed,
    message: emailed ? `Invite emailed to ${email}.` : `Account created. Send ${display_name} this link (it works once):`,
  };
}

export async function newSignInLink(userId: string): Promise<InviteResult> {
  await requireAdmin();
  const service = createSupabaseServiceClient();
  const { data: user, error: userError } = await service.auth.admin.getUserById(userId);
  if (userError || !user.user?.email) return { ok: false, error: "Couldn't find that user." };
  const { data, error } = await service.auth.admin.generateLink({ type: "recovery", email: user.user.email });
  if (error) return { ok: false, error: error.message };
  const link = callbackLink(data.properties.hashed_token, "recovery");
  const emailed = await sendEmail(
    user.user.email,
    "Your sign-in link for the EF Hult Prize at Zewail City admin",
    `Open this link to sign in and set a new password (it works once and expires soon):\n${link}`,
  );
  return {
    ok: true,
    link,
    emailed,
    message: emailed ? `Sign-in link emailed to ${user.user.email}.` : "Send them this link (it works once):",
  };
}

export async function changeRole(userId: string, role: "admin" | "editor"): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (!["admin", "editor"].includes(role)) return { ok: false, error: "Unknown role." };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);
  if (error) return { ok: false, error: friendlyDbError(error) };
  revalidatePath("/admin/users");
  return { ok: true };
}

export async function removeUser(userId: string): Promise<{ ok: boolean; error?: string }> {
  const actor = await requireAdmin();
  if (userId === actor.id) return { ok: false, error: "You can't remove yourself. Ask another admin." };
  const service = createSupabaseServiceClient();
  const { data: profile } = await service.from("profiles").select("email, display_name, role").eq("id", userId).single();
  if (profile?.role === "admin") {
    const { count } = await service.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin");
    if ((count ?? 0) <= 1) return { ok: false, error: "The site must keep at least one admin." };
  }
  const { error } = await service.auth.admin.deleteUser(userId);
  if (error) return { ok: false, error: error.message };
  await logAction(actor, "remove", `${profile?.display_name ?? ""} <${profile?.email ?? ""}>`);
  revalidatePath("/admin/users");
  return { ok: true };
}
