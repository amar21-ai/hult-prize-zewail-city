// Declarative config for the simple content types. The admin list pages,
// forms, validation and server actions are all generated from this, so adding
// a field means adding one entry here. Events have a custom flow instead.

export type Option = { value: string; label: string };

type Base = { name: string; label: string; help?: string; required?: boolean; wide?: boolean };

export type Field =
  | (Base & { type: "text" | "url" | "email"; max?: number; placeholder?: string })
  | (Base & { type: "textarea" | "markdown"; max?: number; rows?: number })
  | (Base & { type: "number"; min?: number; max?: number })
  | (Base & { type: "date" })
  | (Base & { type: "checkbox" })
  | (Base & { type: "select"; options: Option[] })
  | (Base & { type: "relation"; source: "seasons" | "committees" | "events"; emptyLabel?: string })
  | (Base & { type: "image"; altField: string; folder: string })
  | (Base & { type: "blocks" });

export type Resource = {
  key: string;
  table: string;
  singular: string;
  plural: string;
  intro: string;
  titleField: string;
  subtitleField?: string;
  /** Resources with a slug get one generated from the title on create. */
  slugFrom?: string;
  seasonScoped: boolean;
  hasStatus: boolean;
  defaultStatus: "draft" | "published";
  duplicable: boolean;
  order: { column: string; ascending: boolean }[];
  fields: Field[];
  /** Public page to look at after saving. */
  publicPath?: (row: Record<string, unknown>) => string;
};

const seasonField: Field = {
  name: "season_id",
  label: "Season",
  type: "relation",
  source: "seasons",
  required: true,
  help: "Which season this belongs to.",
};

export const resources: Record<string, Resource> = {
  people: {
    key: "people",
    table: "people",
    singular: "Person",
    plural: "Mentors & speakers",
    intro: "Speakers, mentors, judges and hosts. Attach them to events from the event form.",
    titleField: "name",
    subtitleField: "headline",
    slugFrom: "name",
    seasonScoped: false,
    hasStatus: true,
    defaultStatus: "published",
    duplicable: false,
    order: [{ column: "name", ascending: true }],
    publicPath: () => "/people",
    fields: [
      { name: "name", label: "Full name", type: "text", required: true, max: 120 },
      {
        name: "headline",
        label: "Title / headline",
        type: "text",
        max: 160,
        placeholder: "e.g. Founder at …, Professor of …",
        help: "One line shown under the name.",
      },
      { name: "bio", label: "Short bio", type: "textarea", max: 800, rows: 4, help: "Two or three sentences is plenty." },
      {
        name: "photo_path",
        label: "Photo",
        type: "image",
        altField: "photo_alt",
        folder: "people",
        help: "A clear headshot. Square photos look best.",
      },
      { name: "link", label: "Link", type: "url", help: "LinkedIn or personal website (optional)." },
    ],
  },

  academy: {
    key: "academy",
    table: "academy_sessions",
    singular: "Academy session",
    plural: "Academy",
    intro: "The open track (everyone) and team track (formed teams). Link a session to its event once it happens.",
    titleField: "title",
    subtitleField: "track",
    seasonScoped: true,
    hasStatus: true,
    defaultStatus: "draft",
    duplicable: true,
    order: [
      { column: "track", ascending: true },
      { column: "number", ascending: true },
    ],
    publicPath: () => "/academy",
    fields: [
      seasonField,
      {
        name: "track",
        label: "Track",
        type: "select",
        required: true,
        options: [
          { value: "open", label: "Open track (everyone)" },
          { value: "team", label: "Team track (formed teams)" },
        ],
      },
      { name: "number", label: "Session number", type: "number", required: true, min: 1, max: 50 },
      { name: "title", label: "Title", type: "text", required: true, max: 140 },
      { name: "content", label: "What it covers", type: "markdown", rows: 5, help: "Short description. Markdown allowed." },
      {
        name: "deliverable",
        label: "Deliverable",
        type: "text",
        max: 200,
        help: "Team track: what teams leave the session with.",
      },
      {
        name: "event_id",
        label: "Linked event",
        type: "relation",
        source: "events",
        emptyLabel: "No event yet",
        help: "Pick the event where this session happened. Its page will be linked.",
      },
      { name: "slides_url", label: "Slides link", type: "url" },
      { name: "recording_url", label: "Recording link", type: "url" },
    ],
  },

  committees: {
    key: "committees",
    table: "committees",
    singular: "Committee",
    plural: "Committees",
    intro: "Committees group board members on the Team page. A committee is hidden publicly until it has members or a description.",
    titleField: "name",
    seasonScoped: true,
    hasStatus: true,
    defaultStatus: "published",
    duplicable: false,
    order: [{ column: "sort_order", ascending: true }],
    publicPath: () => "/team",
    fields: [
      seasonField,
      { name: "name", label: "Name", type: "text", required: true, max: 100 },
      { name: "description", label: "What this committee does", type: "textarea", rows: 3, max: 600 },
      {
        name: "requirements",
        label: "Who should join",
        type: "textarea",
        rows: 3,
        max: 600,
        help: "Skills or commitment you look for when recruiting.",
      },
      { name: "sort_order", label: "Order", type: "number", min: 0, max: 99, help: "Lower numbers show first." },
    ],
  },

  team: {
    key: "team",
    table: "board_members",
    singular: "Board member",
    plural: "Team",
    intro: "Board members appear as cards on the Team page, grouped by committee. Leave committee empty for the director and deputy.",
    titleField: "name",
    subtitleField: "role_title",
    seasonScoped: true,
    hasStatus: true,
    defaultStatus: "published",
    duplicable: false,
    order: [
      { column: "sort_order", ascending: true },
      { column: "name", ascending: true },
    ],
    publicPath: () => "/team",
    fields: [
      seasonField,
      { name: "name", label: "Full name", type: "text", required: true, max: 120 },
      {
        name: "role_title",
        label: "Role",
        type: "text",
        required: true,
        max: 120,
        placeholder: "e.g. Campus Director, Head of Media",
      },
      {
        name: "committee_id",
        label: "Committee",
        type: "relation",
        source: "committees",
        emptyLabel: "None (director / deputy)",
      },
      { name: "is_lead", label: "Committee head", type: "checkbox", help: "Heads are shown first and larger." },
      { name: "photo_path", label: "Photo", type: "image", altField: "photo_alt", folder: "team" },
      { name: "bio", label: "Short bio", type: "textarea", rows: 3, max: 400 },
      { name: "sort_order", label: "Order", type: "number", min: 0, max: 999, help: "Lower numbers show first." },
    ],
  },

  pages: {
    key: "pages",
    table: "pages",
    singular: "Page",
    plural: "Pages",
    intro: "Editable pages such as About the Hult Prize. Empty sections are never shown.",
    titleField: "title",
    slugFrom: "title",
    seasonScoped: false,
    hasStatus: true,
    defaultStatus: "draft",
    duplicable: false,
    order: [{ column: "title", ascending: true }],
    publicPath: (row) => (row.slug === "about-the-competition" ? "/about" : "/"),
    fields: [
      { name: "title", label: "Page title", type: "text", required: true, max: 120 },
      {
        name: "blocks",
        label: "Sections",
        type: "blocks",
        wide: true,
        help: "Each section has a heading and text. Drag to reorder. Markdown allowed in the text.",
      },
    ],
  },
};

export const RESOURCE_KEYS = Object.keys(resources);

export function getResource(key: string): Resource | null {
  return Object.prototype.hasOwnProperty.call(resources, key) ? resources[key] : null;
}

/** Tables that support trash/restore/duplicate, with how to label rows. */
export const TRASHABLE: Record<string, { label: string; titleField: string; editPath: (id: string) => string }> = {
  events: { label: "Event", titleField: "title", editPath: (id) => `/admin/events/${id}` },
  ...Object.fromEntries(
    Object.values(resources).map((r) => [
      r.table,
      { label: r.singular, titleField: r.titleField, editPath: (id: string) => `/admin/${r.key}/${id}` },
    ]),
  ),
};
