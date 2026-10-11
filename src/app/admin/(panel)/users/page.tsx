import { Notice, PageHeader } from "@/components/admin/form-controls";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { createSupabaseServiceClient } from "@/lib/supabase/admin";
import { InviteForm, UserRow } from "./users-ui";

export const metadata = { title: "Users" };

export default async function UsersPage() {
  const me = await requireAdmin();
  const service = createSupabaseServiceClient();
  const [{ data: profiles }, { data: auth }] = await Promise.all([
    service.from("profiles").select("id, email, display_name, role, created_at").order("created_at"),
    service.auth.admin.listUsers({ perPage: 200 }),
  ]);
  const lastSignIn = Object.fromEntries((auth?.users ?? []).map((u) => [u.id, u.last_sign_in_at ?? null]));
  const users = (profiles ?? []).filter((p) => p.role);
  const admins = users.filter((u) => u.role === "admin").length;

  return (
    <>
      <PageHeader
        title="Users"
        intro="Admins can do everything, including managing users, seasons and settings. Editors can add and edit content, but can't delete other people's work."
      />
      {admins < 2 && (
        <Notice tone="warn" className="mb-6">
          Only one admin left. Make a second person an admin so the site can&apos;t get locked if someone loses access or graduates.
        </Notice>
      )}
      <InviteForm />
      <ul className="mt-6 divide-y-2 divide-lavender overflow-hidden rounded-2xl border-2 border-ink bg-white">
        {users.map((u) => (
          <UserRow
            key={u.id}
            user={{
              id: u.id,
              email: u.email ?? "",
              name: u.display_name ?? u.email ?? "",
              role: u.role as "admin" | "editor",
              detail: lastSignIn[u.id] ? `Last signed in ${formatDate(lastSignIn[u.id])}` : "Hasn't signed in yet",
            }}
            isMe={u.id === me.id}
            isLastAdmin={u.role === "admin" && admins <= 1}
          />
        ))}
      </ul>
    </>
  );
}
