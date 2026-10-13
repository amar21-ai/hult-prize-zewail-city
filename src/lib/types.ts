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
  team_board_open: boolean;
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
  /** Chosen in their profile; event roles are added when shown. */
  roles?: PersonRole[];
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
  /** Optional Arabic versions, shown on the Arabic site. */
  title_ar?: string | null;
  content_ar?: string | null;
  deliverable_ar?: string | null;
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

/** One editable page section. The photo is optional; its description is required when there is one. */
export type PageBlock = {
  id: string;
  heading?: string;
  body?: string;
  /** Optional Arabic versions, shown on the Arabic site. */
  heading_ar?: string;
  body_ar?: string;
  image_path?: string | null;
  image_alt?: string | null;
};

export type SiteSettings = {
  hero_title: string | null;
  hero_subtitle: string | null;
  footer_text: string | null;
  contact_email: string | null;
  social_links: { network: string; url: string }[];
};

export type StartupImage = {
  id: string;
  startup_id: string;
  path: string;
  width: number | null;
  height: number | null;
  alt: string;
  caption: string | null;
  sort_order: number;
};

export type Startup = {
  id: string;
  season_id: string;
  name: string;
  slug: string;
  tagline: string | null;
  problem: string | null;
  solution: string | null;
  description: string | null;
  stage: string | null;
  schools: string | null;
  member_names: string | null;
  logo_path: string | null;
  links: { label: string; url: string }[];
  status: ContentStatus;
  show_publicly: boolean;
  images: StartupImage[];
};

export type Sponsor = {
  id: string;
  season_id: string;
  name: string;
  logo_path: string | null;
  tier: string | null;
  website: string | null;
  sort_order: number;
};

export type Announcement = {
  id: string;
  title: string;
  slug: string;
  body: string | null;
  published_at: string | null;
  created_at: string;
  /** Optional poster or photo, shown whole (never cropped). */
  cover_path: string | null;
  cover_alt: string | null;
  /** Optional button, e.g. "Register now" → a Google Form. */
  cta_label: string | null;
  cta_url: string | null;
  /** Optional Arabic versions, shown on the Arabic site. */
  title_ar?: string | null;
  body_ar?: string | null;
  cta_label_ar?: string | null;
};

export type Faq = { id: string; question: string; answer: string; question_ar?: string | null; answer_ar?: string | null; sort_order: number };

export type CompetitionResult = {
  id: string;
  placement: number | null;
  award: string | null;
  judges_note: string | null;
  startup: Pick<Startup, "id" | "name" | "slug" | "tagline" | "logo_path">;
};

export type SeekerKind = "looking_for_team" | "looking_for_members";
export type ContactMethod = "relay" | "linkedin" | "instagram";

/** Public board post. Never includes email: that lives in `participants`. */
export type TeamSeeker = {
  id: string;
  season_id: string;
  kind: SeekerKind;
  display_name: string;
  school: string | null;
  interests: string[];
  looking_for: string;
  about: string | null;
  contact_method: ContactMethod;
  contact_value: string | null;
  created_at: string;
};
