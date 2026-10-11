import { PageHeader } from "@/components/admin/form-controls";
import { requireStaff } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MessageActions } from "./message-actions";

export const metadata = { title: "Messages" };

type Message = { id: string; name: string; email: string; subject: string | null; message: string; read_at: string | null; created_at: string };

export default async function MessagesPage() {
  const profile = await requireStaff();
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(200);
  const messages = (data ?? []) as Message[];
  const unread = messages.filter((m) => !m.read_at).length;

  return (
    <>
      <PageHeader
        title="Messages"
        intro={`From the contact form on the FAQ page. ${unread ? `${unread} unread.` : "All read."} Reply from your own email; these details are never shown on the site.`}
      />
      {messages.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed border-ink/40 bg-white p-10 text-center font-semibold">No messages yet.</p>
      ) : (
        <ul className="space-y-3">
          {messages.map((m) => (
            <li key={m.id} className={`rounded-2xl border-2 bg-white p-5 ${m.read_at ? "border-ink/20" : "border-magenta"}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-lg font-bold">
                  {!m.read_at && <span className="me-2 rounded-md bg-magenta px-2 py-0.5 align-middle text-xs font-bold text-white uppercase">New</span>}
                  {m.subject || "(no subject)"}
                </p>
                <time className="text-sm text-ink/70" dateTime={m.created_at}>
                  {formatDateTime(m.created_at)}
                </time>
              </div>
              <p className="mt-1 text-sm">
                {m.name} ·{" "}
                <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject ?? "your message"}`)}`} className="font-semibold underline underline-offset-4">
                  {m.email}
                </a>
              </p>
              <p className="mt-3 whitespace-pre-line">{m.message}</p>
              <MessageActions id={m.id} read={Boolean(m.read_at)} canDelete={profile.role === "admin"} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
