import Link from "next/link";
import { Notice, PageHeader, Panel } from "@/components/admin/form-controls";
import { SeasonFilter } from "@/components/admin/season-filter";
import { resolveSeason } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/auth";
import { emailConfigured } from "@/lib/email";
import { contactHref } from "@/lib/find-a-team";
import { formatDateTime } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ContactMethod, SeekerKind } from "@/lib/types";
import { BoardToggle, ForwardButton, MarkRegistrationsSeen, ModerateButtons } from "./moderation-ui";

const t = getDictionary().findTeam;

export const metadata = { title: "Find a team" };

type Post = {
  id: string;
  kind: SeekerKind;
  display_name: string;
  school: string | null;
  interests: string[];
  looking_for: string;
  about: string | null;
  contact_method: ContactMethod;
  contact_value: string | null;
  status: "pending" | "approved" | "rejected";
  review_note: string | null;
  deleted_at: string | null;
  created_at: string;
  participant: { email: string } | null;
};

type Msg = {
  id: string;
  sender_name: string;
  sender_email: string;
  message: string;
  forwarded_at: string | null;
  created_at: string;
  seeker: { display_name: string; participant: { email: string } | null } | null;
};

const TABS = [
  { key: "review", label: "Waiting for review" },
  { key: "live", label: "On the board" },
  { key: "messages", label: "Messages" },
  { key: "registrations", label: "Registrations" },
] as const;

export default async function FindATeamAdminPage({ searchParams }: { searchParams: Promise<{ season?: string; tab?: string }> }) {
  const { season: seasonSlug, tab: tabParam } = await searchParams;
  const profile = await requireStaff();
  const { seasons, season } = await resolveSeason(seasonSlug);
  if (!season) return <PageHeader title="Find a team" intro="Create a season first." />;
  const tab = TABS.find((x) => x.key === tabParam)?.key ?? "review";
  const supabase = await createSupabaseServerClient();

  const [{ data: posts }, { data: messages }, { data: registrations }] = await Promise.all([
    supabase
      .from("team_seekers")
      .select("*, participant:participants(email)")
      .eq("season_id", season.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: true }),
    supabase
      .from("seeker_messages")
      .select("*, seeker:team_seekers!inner(display_name, season_id, participant:participants(email))")
      .eq("seeker.season_id", season.id)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("participants").select("id, name, email, school, created_at, seen_at, team_seekers(id)").eq("season_id", season.id).order("created_at", { ascending: false }),
  ]);

  const all = (posts ?? []) as Post[];
  const pending = all.filter((p) => p.status === "pending");
  const live = all.filter((p) => p.status === "approved");
  const msgs = (messages ?? []) as unknown as Msg[];
  const unforwarded = msgs.filter((m) => !m.forwarded_at).length;
  const regs = (registrations ?? []) as { id: string; name: string; email: string; school: string | null; created_at: string; seen_at: string | null; team_seekers: { id: string }[] }[];
  const newRegs = regs.filter((r) => !r.seen_at).length;
  // Tab counters: things to act on, and new registrations (the total is in the panel title).
  const counts: Record<string, number> = { review: pending.length, live: live.length, messages: unforwarded, registrations: newRegs };
  const base = `/admin/find-a-team?season=${season.slug}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Find a team"
        intro="Approve posts before they appear on the public board. Emails are visible here only, to pass on messages. Never share them publicly."
      />
      <SeasonFilter seasons={seasons} value={season.slug} />

      <Panel title="Board status">
        {profile.role === "admin" ? (
          <BoardToggle seasonId={season.id} open={season.team_board_open} />
        ) : (
          <p>
            The board is <strong>{season.team_board_open ? "open" : "closed"}</strong> for new posts. Only admins can change this.
          </p>
        )}
      </Panel>

      <nav aria-label="Sections" className="flex flex-wrap gap-2">
        {TABS.map((x) => (
          <Link
            key={x.key}
            href={`${base}&tab=${x.key}`}
            aria-current={tab === x.key ? "page" : undefined}
            className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3 font-semibold ${tab === x.key ? "bg-indigo text-white" : "bg-white"}`}
          >
            {x.label}
            {counts[x.key] > 0 && (
              <span className={`rounded-full px-2 text-sm ${tab === x.key ? "bg-white text-indigo" : "bg-magenta text-white"}`}>{counts[x.key]}</span>
            )}
          </Link>
        ))}
      </nav>

      {(tab === "review" || tab === "live") && (
        <ul className="space-y-4">
          {(tab === "review" ? pending : live).length === 0 && (
            <li className="rounded-2xl border-2 border-dashed border-ink/40 bg-white p-10 text-center font-semibold">
              {tab === "review" ? "Nothing waiting. All caught up." : "No posts on the board yet."}
            </li>
          )}
          {(tab === "review" ? pending : live).map((p) => {
            const href = contactHref(p.contact_method, p.contact_value);
            return (
              <li key={p.id} className="rounded-2xl border-2 border-ink bg-white p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-xl font-bold">
                    {p.display_name}
                    <span className="ms-2 rounded-md bg-lavender px-2 py-0.5 align-middle text-xs font-bold uppercase text-indigo">{t.kinds[p.kind]}</span>
                  </p>
                  <time className="text-sm text-ink/70">{formatDateTime(p.created_at)}</time>
                </div>
                <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-[10rem_1fr]">
                  {p.school && (
                    <>
                      <dt className="font-semibold text-ink/70">School</dt>
                      <dd>{p.school}</dd>
                    </>
                  )}
                  <dt className="font-semibold text-ink/70">Looking for</dt>
                  <dd className="text-base">{p.looking_for}</dd>
                  {p.about && (
                    <>
                      <dt className="font-semibold text-ink/70">About</dt>
                      <dd>{p.about}</dd>
                    </>
                  )}
                  {p.interests.length > 0 && (
                    <>
                      <dt className="font-semibold text-ink/70">Interests</dt>
                      <dd>{p.interests.join(", ")}</dd>
                    </>
                  )}
                  <dt className="font-semibold text-ink/70">Public contact</dt>
                  <dd>
                    {p.contact_method === "relay" ? (
                      "Through the club"
                    ) : (
                      <a href={href ?? "#"} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                        {p.contact_method}: {p.contact_value}
                      </a>
                    )}
                  </dd>
                  <dt className="font-semibold text-ink/70">Email (private)</dt>
                  <dd>{p.participant?.email ?? "-"}</dd>
                </dl>
                <ModerateButtons id={p.id} status={p.status} />
              </li>
            );
          })}
        </ul>
      )}

      {tab === "messages" && (
        <>
          {!emailConfigured() && (
            <Notice>
              Email forwarding isn&apos;t set up yet, so pass messages on yourself: use “Forward by email”, then mark it forwarded.
            </Notice>
          )}
          <ul className="space-y-3">
            {msgs.length === 0 && <li className="rounded-2xl border-2 border-dashed border-ink/40 bg-white p-10 text-center font-semibold">No messages yet.</li>}
            {msgs.map((m) => {
              const to = m.seeker?.participant?.email;
              const body = `Hi ${m.seeker?.display_name ?? ""},\n\n${m.sender_name} sent you this message through the Find a team board:\n\n${m.message}\n\nReply to them at ${m.sender_email}.`;
              return (
                <li key={m.id} className={`rounded-2xl border-2 bg-white p-5 ${m.forwarded_at ? "border-ink/20" : "border-magenta"}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-bold">
                      {m.sender_name} → {m.seeker?.display_name}
                    </p>
                    <time className="text-sm text-ink/70">{formatDateTime(m.created_at)}</time>
                  </div>
                  <p className="text-sm text-ink/70">From {m.sender_email}</p>
                  <p className="mt-3 whitespace-pre-line">{m.message}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {to && (
                      <a
                        href={`mailto:${to}?subject=${encodeURIComponent(`${m.sender_name} messaged you on the Find a team board`)}&body=${encodeURIComponent(body)}`}
                        className="inline-flex min-h-11 items-center rounded-lg bg-lavender px-3 text-sm font-semibold"
                      >
                        Forward by email
                      </a>
                    )}
                    <ForwardButton id={m.id} forwarded={Boolean(m.forwarded_at)} />
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {tab === "registrations" && (
        <Panel title={`${regs.length} registered this season`}>
          <MarkRegistrationsSeen />
          <p className="-mt-2 text-sm text-ink/70">
            Private. Download everything from Settings → Backup. “On board: No” means they only registered their interest and asked not to be posted, so there is nothing to review.
          </p>
          {regs.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[36rem] text-start text-sm">
                <thead>
                  <tr className="border-b-2 border-ink text-start">
                    <th className="py-2 pe-3 text-start">Name</th>
                    <th className="py-2 pe-3 text-start">Email</th>
                    <th className="py-2 pe-3 text-start">School</th>
                    <th className="py-2 pe-3 text-start">On board</th>
                    <th className="py-2 text-start">Registered</th>
                  </tr>
                </thead>
                <tbody>
                  {regs.map((r) => (
                    <tr key={r.id} className="border-b border-lavender">
                      <td className="py-2 pe-3 font-semibold">
                        {r.name}
                        {!r.seen_at && <span className="ms-2 rounded-full bg-magenta px-2 py-0.5 text-xs font-bold text-white">New</span>}
                      </td>
                      <td className="py-2 pe-3">{r.email}</td>
                      <td className="py-2 pe-3">{r.school ?? ""}</td>
                      <td className="py-2 pe-3">{r.team_seekers.length ? "Yes" : "No"}</td>
                      <td className="py-2">{formatDateTime(r.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
