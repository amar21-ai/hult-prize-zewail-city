import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import type {
  AcademySession,
  BoardMember,
  Committee,
  EventImage,
  EventRow,
  EventWithRelations,
  PageBlock,
  Person,
  Season,
  SeasonStats,
  SiteSettings,
} from "@/lib/types";

// All public reads go through the anonymous, cookie-less client so pages can be
// statically generated, and RLS guarantees only published content comes back.
// Preview pages pass a signed-in client to see drafts through the same queries.

type DB = SupabaseClient;

const db = (client?: DB) => client ?? createSupabasePublicClient();

async function safe<T>(fallback: T, run: () => Promise<T>): Promise<T> {
  if (!isSupabaseConfigured) return fallback;
  try {
    return await run();
  } catch (error) {
    console.error("[data]", error);
    return fallback;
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
    const { data } = await db().from("seasons").select("*").eq("is_current", true).maybeSingle();
    return (data as Season) ?? null;
  });

export const getSeasonBySlug = (slug: string) =>
  safe<Season | null>(null, async () => {
    const { data } = await db().from("seasons").select("*").eq("slug", slug).maybeSingle();
    return (data as Season) ?? null;
  });

export const getSeasonStats = (seasonId: string) =>
  safe<SeasonStats | null>(null, async () => {
    const { data } = await db().from("season_stats").select("*").eq("season_id", seasonId).maybeSingle();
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
    const { data } = await db().from("events").select("slug");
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
    const [{ data: committees }, { data: members }] = await Promise.all([
      client.from("committees").select("*").eq("season_id", seasonId).order("sort_order"),
      client.from("board_members").select("*").eq("season_id", seasonId).order("sort_order").order("name"),
    ]);
    const all = (members ?? []) as BoardMember[];
    const byLead = (a: BoardMember, b: BoardMember) => Number(b.is_lead) - Number(a.is_lead) || a.sort_order - b.sort_order;
    const groups: TeamGroup[] = [{ committee: null, members: all.filter((m) => !m.committee_id).sort(byLead) }];
    for (const c of (committees ?? []) as Committee[]) {
      groups.push({ committee: c, members: all.filter((m) => m.committee_id === c.id).sort(byLead) });
    }
    // Hide empty sections: a committee shows only with members or a description.
    return groups.filter((g) => g.members.length > 0 || (g.committee && (g.committee.description || g.committee.requirements)));
  });

export const getPeople = () =>
  safe<(Person & { roles: string[] })[]>([], async () => {
    const { data, error } = await db().from("people").select("*, event_people(role)").order("name");
    if (error) throw error;
    return (data ?? []).map((p) => ({
      ...(p as Person),
      roles: [...new Set(((p.event_people ?? []) as { role: string }[]).map((r) => r.role))],
    }));
  });

export const getPage = (slug: string, client?: DB) =>
  safe<{ title: string; blocks: PageBlock[] } | null>(null, async () => {
    const { data } = await db(client).from("pages").select("title, blocks").eq("slug", slug).maybeSingle();
    if (!data) return null;
    // Never render an empty section.
    const blocks = ((data.blocks ?? []) as PageBlock[]).filter((b) => b.heading?.trim() || b.body?.trim());
    return { title: data.title as string, blocks };
  });

export const getSiteSettings = () =>
  safe<SiteSettings | null>(null, async () => {
    const { data } = await db().from("site_settings").select("*").eq("id", 1).maybeSingle();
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
