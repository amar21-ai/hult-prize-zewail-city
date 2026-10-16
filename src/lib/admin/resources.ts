// Declarative config for the simple content types. The admin list pages,
// forms, validation and server actions are all generated from this, so adding
// a field means adding one entry here. Events have a custom flow instead.

export type Option = { value: string; label: string };

/** rtl: an Arabic version of another field, typed right-to-left. */
type Base = { name: string; label: string; help?: string; required?: boolean; wide?: boolean; rtl?: boolean };

export type Field =
  | (Base & { type: "text" | "url" | "email"; max?: number; placeholder?: string })
  | (Base & { type: "textarea" | "markdown"; max?: number; rows?: number })
  | (Base & { type: "number"; min?: number; max?: number; /** Saved when the box is left empty (for NOT NULL columns). */ emptyValue?: number })
  | (Base & { type: "date" })
  | (Base & { type: "checkbox" })
  | (Base & { type: "select"; options: Option[] })
  /** Several of a fixed list, saved as an array (tick boxes). */
  | (Base & { type: "choices"; options: Option[] })
  | (Base & { type: "relation"; source: "seasons" | "committees" | "events"; emptyLabel?: string })
  /** altField: column holding the description. Omit for logos (alt comes from the name).
   *  altFrom: fill the description from this field (portraits shown next to the name), so nobody is asked for it. */
  | (Base & { type: "image"; altField?: string; altFrom?: string; folder: string; maxEdge?: number; crop?: boolean })
  | (Base & { type: "blocks" })
  | (Base & { type: "links"; max?: number })
  /** Child photo table (e.g. startup_images), synced after the row saves. */
  | (Base & { type: "gallery"; table: string; foreignKey: string; folder: string });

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
  /** Rules that involve more than one field. Runs after the field checks, on the client and the server. */
  check?: (data: Record<string, unknown>) => Record<string, string>;
  /** Public page to look at after saving. */
  publicPath?: (row: Record<string, unknown>) => string;
};

const AR_HELP = "Optional. Shown on the Arabic site; leave empty to show the English there.";

/** A text field followed by its Arabic twin (same type and limits, never required). */
function withArabic(field: Field & { type: "text" | "textarea" | "markdown" }, label: string): Field[] {
  const { placeholder: _, ...rest } = field as Field & { placeholder?: string };
  return [field, { ...rest, name: `${field.name}_ar`, label, required: false, rtl: true, help: AR_HELP }];
}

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
    publicPath: (row) => `/people/${row.slug}`,
    fields: [
      { name: "name", label: "Full name", type: "text", required: true, max: 120 },
      {
        name: "roles",
        label: "Role",
        type: "choices",
        options: [
          { value: "mentor", label: "Mentor" },
          { value: "judge", label: "Judge" },
          { value: "speaker", label: "Speaker" },
          { value: "host", label: "Host" },
        ],
        help: "Tick all that apply. Shown under their name. Roles from events they took part in are added automatically.",
      },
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
        altFrom: "name",
        crop: true,
        folder: "people",
        help: "A clear headshot. After choosing it, drag to position the face in the square.",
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
      ...withArabic({ name: "title", label: "Title", type: "text", required: true, max: 140 }, "Title in Arabic"),
      ...withArabic({ name: "content", label: "What it covers", type: "markdown", rows: 5, help: "Short description. Markdown allowed." }, "What it covers, in Arabic"),
      ...withArabic(
        {
          name: "deliverable",
          label: "Deliverable",
          type: "text",
          max: 200,
          help: "Team track: what teams leave the session with.",
        },
        "Deliverable in Arabic",
      ),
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
      { name: "sort_order", label: "Order", type: "number", min: 0, max: 99, emptyValue: 0, help: "Lower numbers show first." },
    ],
  },

  team: {
    key: "team",
    table: "board_members",
    singular: "Board member",
    plural: "Team",
    intro: "The Team page shows the board as an org chart. Director and deputy: leave Committee empty and give the director the lowest Order. Committee members: pick the committee and tick Committee head for the coordinator; the others appear under them.",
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
    check: (d): Record<string, string> =>
      d.is_lead && !d.committee_id ? { committee_id: "Pick the committee this person heads, or untick Committee head." } : {},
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
      { name: "is_lead", label: "Committee head", type: "checkbox", help: "The coordinator: shown at the top of the committee's branch, with the others below." },
      { name: "photo_path", label: "Photo", type: "image", altField: "photo_alt", altFrom: "name", crop: true, folder: "team" },
      { name: "bio", label: "Short bio", type: "textarea", rows: 3, max: 400, help: "Not shown on the org chart. Kept with the member's record." },
      { name: "sort_order", label: "Order", type: "number", min: 0, max: 999, emptyValue: 0, help: "Lower numbers show first: top of the chart for the director/deputy, left to right for committee members. Same number: alphabetical." },
    ],
  },

  pages: {
    key: "pages",
    table: "pages",
    singular: "Page",
    plural: "Pages",
    intro: "Editable pages such as About the EF Hult Prize. Empty sections are never shown.",
    titleField: "title",
    slugFrom: "title",
    seasonScoped: false,
    hasStatus: true,
    defaultStatus: "draft",
    duplicable: false,
    order: [{ column: "title", ascending: true }],
    publicPath: (row) => (row.slug === "about-the-competition" ? "/about" : "/"),
    fields: [
      ...withArabic({ name: "title", label: "Page title", type: "text", required: true, max: 120 }, "Page title in Arabic"),
      {
        name: "blocks",
        label: "Sections",
        type: "blocks",
        wide: true,
        help: "Each section has a heading and text, plus optional Arabic versions for the Arabic site. Drag to reorder. Markdown allowed in the text.",
      },
    ],
  },

  startups: {
    key: "startups",
    table: "startups",
    singular: "Startup",
    plural: "Startups",
    intro:
      "Teams from the program. A startup appears publicly only when it is published AND the team agreed to be shown (the consent box).",
    titleField: "name",
    subtitleField: "tagline",
    slugFrom: "name",
    seasonScoped: true,
    hasStatus: true,
    defaultStatus: "draft",
    duplicable: false,
    order: [{ column: "name", ascending: true }],
    publicPath: (row) => `/startups/${row.slug}`,
    fields: [
      seasonField,
      {
        name: "show_publicly",
        label: "The team agreed to be shown publicly",
        type: "checkbox",
        help: "Required before the startup appears on the site. Ask the team first, including about member names and photos.",
      },
      { name: "name", label: "Startup name", type: "text", required: true, max: 100 },
      { name: "tagline", label: "One-line tagline", type: "text", max: 160, help: "What they do in one sentence." },
      { name: "logo_path", label: "Logo", type: "image", folder: "logos", maxEdge: 800, help: "PNG with a transparent background works best." },
      { name: "problem", label: "Problem", type: "textarea", rows: 3, max: 1000 },
      { name: "solution", label: "Solution", type: "textarea", rows: 3, max: 1000 },
      { name: "description", label: "More about them", type: "markdown", rows: 5, max: 5000 },
      { name: "stage", label: "Stage", type: "text", max: 60, placeholder: "e.g. Idea, Prototype, Pilot" },
      { name: "schools", label: "Schools", type: "text", max: 200, help: "Comma-separated, e.g. Engineering, Science." },
      { name: "member_names", label: "Team members", type: "textarea", rows: 2, max: 600, help: "Comma-separated names, as the team wants them shown." },
      { name: "links", label: "Links", type: "links", max: 6, help: "Website, LinkedIn, demo video…" },
      {
        name: "images",
        label: "Photos",
        type: "gallery",
        table: "startup_images",
        foreignKey: "startup_id",
        folder: "startups",
        wide: true,
        help: "Product shots, the team at work, the pitch.",
      },
    ],
  },

  sponsors: {
    key: "sponsors",
    table: "sponsors",
    singular: "Sponsor",
    plural: "Sponsors & partners",
    intro: "Organisations supporting this season. Shown on the Sponsors page and in the strip on the home page.",
    titleField: "name",
    subtitleField: "tier",
    seasonScoped: true,
    hasStatus: true,
    defaultStatus: "draft",
    duplicable: false,
    order: [
      { column: "sort_order", ascending: true },
      { column: "name", ascending: true },
    ],
    publicPath: () => "/sponsors",
    fields: [
      seasonField,
      { name: "name", label: "Name", type: "text", required: true, max: 120 },
      { name: "logo_path", label: "Logo", type: "image", folder: "logos", maxEdge: 800, help: "PNG with a transparent background works best." },
      {
        name: "tier",
        label: "Tier",
        type: "text",
        max: 40,
        placeholder: "e.g. Title sponsor, Partner",
        help: "Sponsors with the same tier are grouped together. Leave empty for a general list.",
      },
      { name: "website", label: "Website", type: "url" },
      { name: "sort_order", label: "Order", type: "number", min: 0, max: 999, emptyValue: 0, help: "Lower numbers show first." },
    ],
  },

  news: {
    key: "news",
    table: "announcements",
    singular: "News post",
    plural: "News",
    intro: "Announcements and updates. The newest published posts also show on the home page.",
    titleField: "title",
    slugFrom: "title",
    seasonScoped: false,
    hasStatus: true,
    defaultStatus: "draft",
    duplicable: true,
    order: [
      { column: "published_at", ascending: false },
      { column: "created_at", ascending: false },
    ],
    publicPath: (row) => `/news/${row.slug}`,
    fields: [
      ...withArabic({ name: "title", label: "Headline", type: "text", required: true, max: 140 }, "Headline in Arabic"),
      ...withArabic(
        {
          name: "body",
          label: "Text",
          type: "markdown",
          rows: 10,
          max: 20000,
          wide: true,
          help: "Use **bold**, lists with - , and [links](https://…). The date is set automatically when you publish.",
        },
        "Text in Arabic",
      ),
      {
        name: "cover_path",
        label: "Cover image",
        type: "image",
        altField: "cover_alt",
        folder: "news",
        maxEdge: 2000,
        help: "Optional. Your announcement poster or a photo. Shown whole, never cropped, so text on a poster stays readable. In the description, write what the poster says.",
      },
      { name: "cta_label", label: "Button text", type: "text", max: 40, placeholder: "e.g. Register now", help: "Optional. A big button on the post. Leave empty for “Register”." },
      { name: "cta_label_ar", label: "Button text in Arabic", type: "text", max: 40, rtl: true, placeholder: "مثال: سجّل الآن", help: "Optional. Leave empty for “سجّل الآن”." },
      { name: "cta_url", label: "Button link", type: "url", help: "Where the button goes, e.g. your Google Form. Must start with https://" },
    ],
    check: (d): Record<string, string> => ((d.cta_label || d.cta_label_ar) && !d.cta_url ? { cta_url: "Add the link the button should open." } : {}),
  },

  faq: {
    key: "faq",
    table: "faqs",
    singular: "Question",
    plural: "FAQ",
    intro: "Common questions, shown on the FAQ & contact page.",
    titleField: "question",
    seasonScoped: false,
    hasStatus: true,
    defaultStatus: "draft",
    duplicable: false,
    order: [{ column: "sort_order", ascending: true }],
    publicPath: () => "/faq",
    fields: [
      ...withArabic({ name: "question", label: "Question", type: "text", required: true, max: 200 }, "Question in Arabic"),
      ...withArabic({ name: "answer", label: "Answer", type: "markdown", required: true, rows: 5, max: 4000 }, "Answer in Arabic"),
      { name: "sort_order", label: "Order", type: "number", min: 0, max: 999, emptyValue: 0, help: "Lower numbers show first." },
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
