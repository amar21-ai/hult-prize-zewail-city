// Row types for the tables the app reads. Kept by hand because the database
// is not reachable from every dev network; mirror supabase/migrations.

export type ContentStatus = "draft" | "published";

export type EventType =
  | "orientation"
  | "open_session"
  | "team_session"
  | "pitch_clinic"
  | "competition_day"
  | "workshop"
  | "other";

export const EVENT_TYPES: EventType[] = [
  "orientation",
  "open_session",
  "team_session",
  "pitch_clinic",
  "competition_day",
  "workshop",
  "other",
];

export type PersonRole = "speaker" | "mentor" | "judge" | "host";
export const PERSON_ROLES: PersonRole[] = ["speaker", "mentor", "judge", "host"];

export type Season = {
  id: string;
  name: string;
  slug: string;
  is_current: boolean;
  start_date: string | null;
  end_date: string | null;
  competition_published: boolean;
};

export type SeasonStats = {
  season_id: string;
  registered_count: number | null;
  attended_any_session_count: number | null;
  teams_formed_count: number | null;
  finalists_count: number | null;
  regionals_team_count: number | null;
  schools_count: number | null;
};

export type EventImage = {
  id: string;
  event_id: string;
  path: string;
  width: number | null;
  height: number | null;
  alt: string;
  caption: string | null;
  sort_order: number;
  show_publicly: boolean;
};

export type Person = {
  id: string;
  name: string;
  slug: string;
  headline: string | null;
  bio: string | null;
  photo_path: string | null;
  photo_alt: string | null;
  link: string | null;
  status: ContentStatus;
};

export type EventRow = {
  id: string;
  season_id: string;
  type: EventType;
  title: string;
  slug: string;
  date: string | null;
  location: string | null;
  summary: string | null;
  points_covered: string[];
  attendee_count: number | null;
  registrations_count: number | null;
  feedback_score: number | null;
  schools_represented: number | null;
  cover_image_id: string | null;
  status: ContentStatus;
  deleted_at: string | null;
  created_by: string | null;
  updated_at: string;
};

export type EventWithRelations = EventRow & {
  season?: Pick<Season, "name" | "slug"> | null;
  images: EventImage[];
  people: { role: PersonRole; sort_order: number; person: Person }[];
};

export type AcademySession = {
  id: string;
  season_id: string;
  track: "open" | "team";
  number: number;
  title: string;
  content: string | null;
  deliverable: string | null;
  event_id: string | null;
  slides_url: string | null;
  recording_url: string | null;
  status: ContentStatus;
};

export type Committee = {
  id: string;
  season_id: string;
  name: string;
  description: string | null;
  requirements: string | null;
  sort_order: number;
};

export type BoardMember = {
  id: string;
  season_id: string;
  committee_id: string | null;
  name: string;
  role_title: string;
  photo_path: string | null;
  photo_alt: string | null;
  bio: string | null;
  is_lead: boolean;
  sort_order: number;
};

export type PageBlock = { id: string; heading?: string; body?: string };

export type SiteSettings = {
  hero_title: string | null;
  hero_subtitle: string | null;
  footer_text: string | null;
  contact_email: string | null;
  social_links: { network: string; url: string }[];
};
