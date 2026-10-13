import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import type {
  AcademySession,
  Announcement,
  CompetitionResult,
  Faq,
  Sponsor,
  Startup,
  TeamSeeker,
  BoardMember,
  Committee,
  EventImage,
  EventRow,
  EventWithRelations,
  PageBlock,
  Person,
  PersonRole,
  Season,
  SeasonStats,
  SiteSettings,
} from "@/lib/types";

// All public reads go through the anonymous, cookie-less client so pages can be
// statically generated, and RLS guarantees only published content comes back.
// Preview pages pass a signed-in client to see drafts through the same queries.

type DB = SupabaseClient;

const db = (client?: DB) => client ?? createSupabasePublicClient();

/**
 * Fallback only when Supabase isn't configured (local dev without keys).
 * Real errors are rethrown on purpose: a failed build then stops instead of
 * shipping empty pages, and a failed background refresh keeps serving the
 * last good version of the page instead of replacing it with an empty one.
 */
async function safe<T>(fallback: T, run: () => Promise<T>): Promise<T> {
  if (!isSupabaseConfigured) return fallback;
  try {
    return await run();
  } catch (error) {
    console.error("[data]", error);
    throw error;
  }
}

const EVENT_SELECT = `
  *,
  season:seasons(name, slug),
  images:event_images!event_images_event_id_fkey(*),
  people:event_people(role, sort_order, person:people(*))
`;

function normalizeEvent(row: Record<string, unknown>): EventWithRelations {
  const e = row as unknown as EventWithRelations;
  return {
    ...e,
    images: [...(e.images ?? [])].sort((a, b) => a.sort_order - b.sort_order),
    people: (e.people ?? []).filter((p) => p.person).sort((a, b) => a.sort_order - b.sort_order),
  };
}

export function coverOf(event: Pick<EventWithRelations, "cover_image_id" | "images">): EventImage | null {
  return event.images.find((i) => i.id === event.cover_image_id) ?? event.images[0] ?? null;
}

export const getSeasons = () =>
  safe<Season[]>([], async () => {
    const { data, error } = await db().from("seasons").select("*").order("start_date", { ascending: false, nullsFirst: true }).order("name", { ascending: false });
    if (error) throw error;
    return data as Season[];
  });

export const getCurrentSeason = () =>
  safe<Season | null>(null, async () => {
    const { data, error } = await db().from("seasons").select("*").eq("is_current", true).maybeSingle();
    if (error) throw error;
    return (data as Season) ?? null;
  });

export const getSeasonBySlug = (slug: string) =>
  safe<Season | null>(null, async () => {
    const { data, error } = await db().from("seasons").select("*").eq("slug", slug).maybeSingle();
    if (error) throw error;
    return (data as Season) ?? null;
  });

export const getSeasonStats = (seasonId: string) =>
  safe<SeasonStats | null>(null, async () => {
    const { data, error } = await db().from("season_stats").select("*").eq("season_id", seasonId).maybeSingle();
    if (error) throw error;
    return (data as SeasonStats) ?? null;
  });

export const getEvents = (opts: { seasonId?: string } = {}) =>
  safe<EventWithRelations[]>([], async () => {
    let q = db().from("events").select(EVENT_SELECT).order("date", { ascending: false, nullsFirst: false });
    if (opts.seasonId) q = q.eq("season_id", opts.seasonId);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []).map(normalizeEvent);
  });

export const getEventBySlug = (slug: string, client?: DB) =>
  safe<EventWithRelations | null>(null, async () => {
    const { data, error } = await db(client).from("events").select(EVENT_SELECT).eq("slug", slug).maybeSingle();
    if (error) throw error;
    return data ? normalizeEvent(data) : null;
  });

export const getEventById = (id: string, client?: DB) =>
  safe<EventWithRelations | null>(null, async () => {
    const { data, error } = await db(client).from("events").select(EVENT_SELECT).eq("id", id).maybeSingle();
    if (error) throw error;
    return data ? normalizeEvent(data) : null;
  });

export const getPublishedEventSlugs = () =>
  safe<string[]>([], async () => {
    const { data, error } = await db().from("events").select("slug");
    if (error) throw error;
    return (data ?? []).map((r) => r.slug as string);
  });

export type AcademySessionWithEvent = AcademySession & { event: Pick<EventRow, "slug" | "title" | "date"> | null };

export const getAcademy = (seasonId: string) =>
  safe<AcademySessionWithEvent[]>([], async () => {
    const { data, error } = await db()
      .from("academy_sessions")
      .select("*, event:events(slug, title, date)")
      .eq("season_id", seasonId)
      .order("track")
      .order("number");
    if (error) throw error;
    return data as AcademySessionWithEvent[];
  });

export type TeamGroup = { committee: Committee | null; members: BoardMember[] };

export const getTeam = (seasonId: string) =>
  safe<TeamGroup[]>([], async () => {
    const client = db();
    const [{ data: committees, error: cErr }, { data: members, error: mErr }] = await Promise.all([
      client.from("committees").select("*").eq("season_id", seasonId).order("sort_order"),
      client.from("board_members").select("*").eq("season_id", seasonId).order("sort_order").order("name"),
    ]);
    if (cErr || mErr) throw cErr ?? mErr;
    const all = (members ?? []) as BoardMember[];
    const byLead = (a: BoardMember, b: BoardMember) => Number(b.is_lead) - Number(a.is_lead) || a.sort_order - b.sort_order;
    const groups: TeamGroup[] = [{ committee: null, members: all.filter((m) => !m.committee_id) }];
    for (const c of (committees ?? []) as Committee[]) {
      groups.push({ committee: c, members: all.filter((m) => m.committee_id === c.id).sort(byLead) });
    }
    // Hide empty sections: a committee shows only with members or a description.
    return groups.filter((g) => g.members.length > 0 || (g.committee && (g.committee.description || g.committee.requirements)));
  });

/** Roles picked in the profile first, then any others from the events they took part in. */
const allRoles = (p: { roles?: PersonRole[] | null; event_people?: { role: PersonRole }[] | null }): PersonRole[] => [
  ...new Set([...(p.roles ?? []), ...(p.event_people ?? []).map((r) => r.role)]),
];

export type PersonWithRoles = Omit<Person, "roles"> & { roles: PersonRole[] };

export const getPeople = () =>
  safe<PersonWithRoles[]>([], async () => {
    const { data, error } = await db().from("people").select("*, event_people(role)").order("name");
    if (error) throw error;
    return (data ?? []).map((p) => ({ ...(p as Person), roles: allRoles(p) }));
  });

export type PersonEvent = { role: PersonRole; event: Pick<EventRow, "title" | "slug" | "date"> };
export type PersonProfile = PersonWithRoles & { events: PersonEvent[] };

export const getPersonBySlug = (slug: string, client?: DB) =>
  safe<PersonProfile | null>(null, async () => {
    const { data, error } = await db(client)
      .from("people")
      .select("*, event_people(role, event:events(title, slug, date))")
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    // Unpublished events come back empty (RLS), so they're dropped.
    const events = ((data.event_people ?? []) as { role: PersonRole; event: PersonEvent["event"] | null }[])
      .filter((e): e is PersonEvent => Boolean(e.event))
      .sort((a, b) => (b.event.date ?? "").localeCompare(a.event.date ?? ""));
    return { ...(data as Person), roles: allRoles(data), events };
  });

export const getPeopleSlugs = () =>
  safe<string[]>([], async () => {
    const { data, error } = await db().from("people").select("slug");
    if (error) throw error;
    return (data ?? []).map((r) => r.slug as string);
  });

export const getPage = (slug: string, client?: DB) =>
  safe<{ title: string; title_ar: string | null; blocks: PageBlock[] } | null>(null, async () => {
    const { data, error } = await db(client).from("pages").select("title, title_ar, blocks").eq("slug", slug).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return { title: data.title as string, title_ar: (data.title_ar as string | null) ?? null, blocks: (data.blocks ?? []) as PageBlock[] };
  });

export const getSiteSettings = () =>
  safe<SiteSettings | null>(null, async () => {
    const { data, error } = await db().from("site_settings").select("*").eq("id", 1).maybeSingle();
    if (error) throw error;
    return (data as SiteSettings) ?? null;
  });

export type Impact = {
  eventsHeld: number;
  totalAttendees: number;
  schools: number | null;
  funnel: { key: keyof SeasonStats; value: number }[];
};

export function computeImpact(events: EventWithRelations[], stats: SeasonStats | null): Impact {
  const now = Date.now();
  const past = events.filter((e) => e.date && new Date(e.date).getTime() <= now);
  const funnelKeys: (keyof SeasonStats)[] = [
    "registered_count",
    "attended_any_session_count",
    "teams_formed_count",
    "finalists_count",
    "regionals_team_count",
  ];
  return {
    eventsHeld: past.length,
    totalAttendees: past.reduce((sum, e) => sum + (e.attendee_count ?? 0), 0),
    schools: stats?.schools_count ?? null,
    funnel: funnelKeys
      .map((key) => ({ key, value: (stats?.[key] as number | null) ?? 0 }))
      .filter((f) => f.value > 0),
  };
}

// ---------------------------------------------------------------------------
// Phase 2: startups, competition, sponsors, news, FAQ, gallery
// ---------------------------------------------------------------------------

function normalizeStartup(row: Record<string, unknown>): Startup {
  const s = row as unknown as Startup;
  return { ...s, links: s.links ?? [], images: [...(s.images ?? [])].sort((a, b) => a.sort_order - b.sort_order) };
}

export const getStartups = (opts: { seasonId?: string; limit?: number } = {}) =>
  safe<Startup[]>([], async () => {
    let q = db().from("startups").select("*, images:startup_images(*)").order("name");
    if (opts.seasonId) q = q.eq("season_id", opts.seasonId);
    if (opts.limit) q = q.limit(opts.limit);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []).map(normalizeStartup);
  });

export const getStartupBySlug = (slug: string, client?: DB) =>
  safe<Startup | null>(null, async () => {
    const { data, error } = await db(client).from("startups").select("*, images:startup_images(*)").eq("slug", slug).maybeSingle();
    if (error) throw error;
    return data ? normalizeStartup(data) : null;
  });

export const getStartupById = (id: string, client?: DB) =>
  safe<Startup | null>(null, async () => {
    const { data, error } = await db(client).from("startups").select("*, images:startup_images(*)").eq("id", id).maybeSingle();
    if (error) throw error;
    return data ? normalizeStartup(data) : null;
  });

export const getPublishedStartupSlugs = () =>
  safe<string[]>([], async () => {
    const { data, error } = await db().from("startups").select("slug");
    if (error) throw error;
    return (data ?? []).map((r) => r.slug as string);
  });

export const getSponsors = (seasonId: string) =>
  safe<Sponsor[]>([], async () => {
    const { data, error } = await db().from("sponsors").select("*").eq("season_id", seasonId).order("sort_order").order("name");
    if (error) throw error;
    return (data ?? []) as Sponsor[];
  });

const NEWS_COLUMNS = "id, title, slug, body, published_at, created_at, cover_path, cover_alt, cta_label, cta_url, title_ar, body_ar, cta_label_ar";

export const getAnnouncements = (limit?: number) =>
  safe<Announcement[]>([], async () => {
    let q = db().from("announcements").select(NEWS_COLUMNS).order("published_at", { ascending: false, nullsFirst: false });
    if (limit) q = q.limit(limit);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []) as Announcement[];
  });

export const getAnnouncementBySlug = (slug: string, client?: DB) =>
  safe<Announcement | null>(null, async () => {
    const { data, error } = await db(client).from("announcements").select(NEWS_COLUMNS).eq("slug", slug).maybeSingle();
    if (error) throw error;
    return (data as Announcement) ?? null;
  });

export const getAnnouncementSlugs = () =>
  safe<string[]>([], async () => {
    const { data, error } = await db().from("announcements").select("slug");
    if (error) throw error;
    return (data ?? []).map((r) => r.slug as string);
  });

export const getFaqs = () =>
  safe<Faq[]>([], async () => {
    const { data, error } = await db().from("faqs").select("id, question, answer, question_ar, answer_ar, sort_order").order("sort_order").order("question");
    if (error) throw error;
    return (data ?? []) as Faq[];
  });

export type Competition = {
  season: Season;
  event: EventWithRelations | null;
  results: CompetitionResult[];
};

/** The competition section is public only when the season's flag is on (RLS enforces results too). */
export async function getCompetition(season: Season): Promise<Competition | null> {
  if (!season.competition_published) return null;
  return safe<Competition | null>(null, async () => {
    const { data: ev, error: evError } = await db()
      .from("events")
      .select(EVENT_SELECT)
      .eq("season_id", season.id)
      .eq("type", "competition_day")
      .order("date", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (evError) throw evError;
    const event = ev ? normalizeEvent(ev) : null;
    let results: CompetitionResult[] = [];
    if (event) {
      const { data, error } = await db()
        .from("competition_results")
        .select("id, placement, award, judges_note, startup:startups(id, name, slug, tagline, logo_path)")
        .eq("event_id", event.id)
        .order("placement", { ascending: true, nullsFirst: false });
      if (error) throw error;
      results = ((data ?? []) as unknown as CompetitionResult[]).filter((r) => r.startup);
    }
    return { season, event, results };
  });
}

export type GalleryPhoto = EventImage & { event: { title: string; slug: string; date: string | null } };

export const getGalleryPhotos = (opts: { seasonId?: string; limit?: number } = {}) =>
  safe<GalleryPhoto[]>([], async () => {
    // Inner join on events: RLS hides photos of unpublished events, and this drops them.
    let q = db()
      .from("event_images")
      .select("*, event:events!event_images_event_id_fkey!inner(title, slug, date, season_id)")
      .eq("show_publicly", true)
      .order("created_at", { ascending: false });
    if (opts.seasonId) q = q.eq("event.season_id", opts.seasonId);
    if (opts.limit) q = q.limit(opts.limit);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []) as GalleryPhoto[];
  });

// ---------------------------------------------------------------------------
// Phase 3: Find a team
// ---------------------------------------------------------------------------

// Explicit columns: the board never selects participant_id or moderation fields.
const SEEKER_PUBLIC = "id, season_id, kind, display_name, school, interests, looking_for, about, contact_method, contact_value, created_at";

export const getBoard = (seasonId: string) =>
  safe<TeamSeeker[]>([], async () => {
    const { data, error } = await db().from("team_seekers").select(SEEKER_PUBLIC).eq("season_id", seasonId).order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as TeamSeeker[];
  });

export const getSeekerById = (id: string) =>
  safe<TeamSeeker | null>(null, async () => {
    const { data, error } = await db().from("team_seekers").select(SEEKER_PUBLIC).eq("id", id).maybeSingle();
    if (error) throw error;
    return (data as TeamSeeker) ?? null;
  });
