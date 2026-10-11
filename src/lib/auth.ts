import "server-only";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type Role = "admin" | "editor";

export type StaffProfile = {
  id: string;
  email: string | null;
  display_name: string | null;
  role: Role;
};

/** The signed-in user's profile, or null. Never trust the role from the client. */
export async function getProfile() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("id, email, display_name, role")
    .eq("id", user.id)
    .single();

  return (data ?? { id: user.id, email: user.email ?? null, display_name: null, role: null }) as Omit<
    StaffProfile,
    "role"
  > & { role: Role | null };
}

/** Use at the top of every admin page and server action. */
export async function requireStaff(): Promise<StaffProfile> {
  const profile = await getProfile();
  if (!profile) redirect("/admin/login");
  if (!profile.role) redirect("/admin/login?error=no-access");
  return profile as StaffProfile;
}

export async function requireAdmin(): Promise<StaffProfile> {
  const profile = await requireStaff();
  if (profile.role !== "admin") redirect("/admin?error=admins-only");
  return profile;
}
