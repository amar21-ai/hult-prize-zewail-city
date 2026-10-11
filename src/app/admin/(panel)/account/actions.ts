"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AccountState = { error?: string; message?: string };

const schema = z.object({
  display_name: z.string().trim().min(1, "Enter your name").max(80),
  password: z
    .string()
    .refine((v) => v === "" || v.length >= 10, "Use at least 10 characters for your password"),
});

export async function updateAccount(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const profile = await requireStaff();
  const parsed = schema.safeParse({
    display_name: formData.get("display_name"),
    password: formData.get("password") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.display_name })
    .eq("id", profile.id);
  if (error) return { error: "Couldn't save your name. Try again." };

  if (parsed.data.password) {
    const { error: pwError } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (pwError) return { error: pwError.message };
  }

  revalidatePath("/admin", "layout");
  return { message: "Saved." };
}
