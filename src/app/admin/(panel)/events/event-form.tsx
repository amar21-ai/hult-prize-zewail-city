"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Plus, Trash } from "@/components/icons";
import { describedBy, FieldShell, inputClass, Panel } from "@/components/admin/form-controls";
import { GalleryUploader, type GalleryItem } from "@/components/admin/gallery-uploader";
import { SaveBar } from "@/components/admin/save-bar";
import { SortableList } from "@/components/admin/sortable";
import type { SaveIntent } from "@/lib/admin/errors";
import { EVENT_TYPES, PERSON_ROLES, type EventType, type PersonRole } from "@/lib/types";
import { createPersonInline, saveEvent } from "./actions";

export type EventFormInitial = {
  id: string;
  isNew: boolean;
  season_id: string;
  type: EventType | "";
  title: string;
  date: string; // Cairo local "YYYY-MM-DDTHH:mm"
  location: string;
  summary: string;
  points_covered: string[];
  attendee_count: string;
  registrations_count: string;
  schools_represented: string;
  feedback_score: string;
  status: "draft" | "published";
  images: GalleryItem[];
  cover_path: string | null;
  people: { person_id: string; role: PersonRole }[];
};

type PersonOption = { id: string; name: string; headline: string | null };

export function EventForm({
  initial,
  seasons,
  people: initialPeople,
  typeLabels,
  roleLabels,
}: {
  initial: EventFormInitial;
  seasons: { value: string; label: string }[];
  people: PersonOption[];
  typeLabels: Record<EventType, string>;
  roleLabels: Record<PersonRole, string>;
}) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [points, setPoints] = useState(() => initial.points_covered.map((text) => ({ key: crypto.randomUUID(), text })));
  const [people, setPeople] = useState(initialPeople);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<SaveIntent | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [newPerson, setNewPerson] = useState<{ name: string; headline: string; role: PersonRole } | null>(null);
  const [personError, setPersonError] = useState<string | null>(null);

  const set = <K extends keyof EventFormInitial>(key: K, value: EventFormInitial[K]) => {
    setV((s) => ({ ...s, [key]: value }));
    if (errors[key as string]) setErrors(({ [key as string]: _, ...rest }) => rest);
  };

  const peopleById = useMemo(() => Object.fromEntries(people.map((p) => [p.id, p])), [people]);

  function clientCheck() {
    const e: Record<string, string> = {};
    if (!v.type) e.type = "Pick an event type.";
    if (!v.title.trim()) e.title = "Give the event a title.";
    if (!v.date) e.date = "Pick the date and time.";
    if (!v.season_id) e.season_id = "Pick a season.";
    v.images.forEach((img, i) => {
      if (!img.alt.trim()) e[`images.${i}.alt`] = "Describe this photo.";
    });
    for (const k of ["attendee_count", "registrations_count", "schools_represented"] as const) {
      if (v[k] !== "" && !/^\d+$/.test(v[k])) e[k] = "Enter a whole number.";
    }
    if (v.feedback_score !== "" && !(Number(v.feedback_score) >= 0 && Number(v.feedback_score) <= 10)) {
      e.feedback_score = "Score is 0–10.";
    }
    return e;
  }

  async function save(intent: SaveIntent) {
    setMessage(null);
    setFormError(null);
    const e = clientCheck();
    if (Object.keys(e).length) {
      setErrors(e);
      setFormError(`${Object.keys(e).length === 1 ? "One field needs" : "Some fields need"} attention.`);
      const first = Object.keys(e)[0];
      document.getElementById(first.startsWith("images.") ? "photos" : `f-${first}`)?.focus();
      return;
    }
    setPending(intent);
    const result = await saveEvent(
      {
        ...v,
        type: v.type as EventType,
        points_covered: points.map((p) => p.text),
        images: v.images.map(({ key: _key, ...img }) => img),
      },
      v.isNew,
      intent,
    );
    setPending(null);
    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      setFormError(result.error);
      return;
    }
    const status = intent === "publish" ? "published" : intent === "draft" ? "draft" : v.status;
    setV((s) => ({ ...s, status }));
    setMessage(result.message ?? (intent === "publish" ? "Published. It's live on the site." : "Saved as draft."));
    if (v.isNew) router.replace(`/admin/events/${v.id}?created=1`);
    else router.refresh();
  }

  async function addNewPerson() {
    if (!newPerson) return;
    setPersonError(null);
    const r = await createPersonInline({ name: newPerson.name, headline: newPerson.headline });
    if (!r.ok) return setPersonError(r.error);
    setPeople((p) => [...p, r.person].sort((a, b) => a.name.localeCompare(b.name)));
    set("people", [...v.people, { person_id: r.person.id, role: newPerson.role }]);
    setNewPerson(null);
  }

  const field = (name: string) => ({
    id: `f-${name}`,
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": describedBy(`f-${name}`, undefined, errors[name]),
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save(v.status === "published" ? "publish" : "draft");
      }}
      className="space-y-6"
    >
      <Panel title="1. What kind of event?">
        <fieldset>
          <legend className="sr-only">Event type</legend>
          <div id="f-type" tabIndex={-1} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {EVENT_TYPES.map((type) => (
              <label
                key={type}
                className={`flex min-h-12 cursor-pointer items-center rounded-xl border-2 px-3 py-2 font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-magenta ${
                  v.type === type ? "border-magenta bg-pink/15" : "border-ink/25 bg-white"
                }`}
              >
                <input
                  type="radio"
                  name="type"
                  value={type}
                  checked={v.type === type}
                  onChange={() => set("type", type)}
                  className="sr-only"
                />
                {typeLabels[type]}
              </label>
            ))}
          </div>
          {errors.type && <p className="mt-2 text-sm font-semibold text-magenta">{errors.type}</p>}
        </fieldset>
      </Panel>

      <Panel title="2. The basics">
        <FieldShell id="f-title" label="Title" required error={errors.title}>
          <input {...field("title")} value={v.title} onChange={(e) => set("title", e.target.value)} className={inputClass} />
        </FieldShell>
        <div className="grid gap-5 sm:grid-cols-2">
          <FieldShell id="f-date" label="Date and time" required help="Cairo time." error={errors.date}>
            <input
              {...field("date")}
              type="datetime-local"
              value={v.date}
              onChange={(e) => set("date", e.target.value)}
              className={inputClass}
            />
          </FieldShell>
          <FieldShell id="f-location" label="Place" help="e.g. Helmy Hall, Zewail City" error={errors.location}>
            <input {...field("location")} value={v.location} onChange={(e) => set("location", e.target.value)} className={inputClass} />
          </FieldShell>
        </div>
        {seasons.length > 1 && (
          <FieldShell id="f-season_id" label="Season" required error={errors.season_id}>
            <select {...field("season_id")} value={v.season_id} onChange={(e) => set("season_id", e.target.value)} className={inputClass}>
              {seasons.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </FieldShell>
        )}
        <FieldShell id="f-summary" label="Summary" help="A few sentences on what happened. Shown at the top of the event page." error={errors.summary}>
          <textarea {...field("summary")} rows={4} value={v.summary} onChange={(e) => set("summary", e.target.value)} className={inputClass} />
        </FieldShell>
      </Panel>

      <Panel title="3. Points covered">
        <p className="-mt-2 text-sm text-ink/70">The main takeaways, in order. One per line.</p>
        <SortableList
          items={points}
          onChange={setPoints}
          getKey={(p) => p.key}
          label={(_, i) => `point ${i + 1}`}
          renderItem={(p, i) => (
            <div className="flex gap-2">
              <input
                aria-label={`Point ${i + 1}`}
                value={p.text}
                onChange={(e) => setPoints((all) => all.map((x) => (x.key === p.key ? { ...x, text: e.target.value } : x)))}
                className={inputClass}
              />
              <button
                type="button"
                aria-label={`Remove point ${i + 1}`}
                onClick={() => setPoints((all) => all.filter((x) => x.key !== p.key))}
                className="grid size-11 shrink-0 place-items-center rounded-lg text-magenta hover:bg-lavender"
              >
                <Trash size={20} />
              </button>
            </div>
          )}
        />
        <button
          type="button"
          className="btn bg-white text-ink"
          onClick={() => setPoints((all) => [...all, { key: crypto.randomUUID(), text: "" }])}
        >
          <Plus /> Add a point
        </button>
      </Panel>

      <Panel title="4. Speakers, mentors and judges">
        {v.people.length > 0 && (
          <ul className="space-y-2">
            {v.people.map((p, i) => (
              <li key={`${p.person_id}-${i}`} className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-ink/20 p-2 ps-3">
                <span className="min-w-0 flex-1 font-semibold">
                  {peopleById[p.person_id]?.name ?? "Unknown"}
                  {peopleById[p.person_id]?.headline && (
                    <span className="block text-sm font-normal text-ink/70">{peopleById[p.person_id]?.headline}</span>
                  )}
                </span>
                <select
                  aria-label="Role"
                  value={p.role}
                  onChange={(e) =>
                    set(
                      "people",
                      v.people.map((x, j) => (j === i ? { ...x, role: e.target.value as PersonRole } : x)),
                    )
                  }
                  className="min-h-11 rounded-lg border-2 border-ink/60 bg-white px-2"
                >
                  {PERSON_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {roleLabels[r]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label="Remove"
                  onClick={() => set("people", v.people.filter((_, j) => j !== i))}
                  className="grid size-11 place-items-center rounded-lg text-magenta hover:bg-lavender"
                >
                  <Trash size={20} />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1">
            <span className="mb-1 block font-semibold">Add someone from the directory</span>
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) set("people", [...v.people, { person_id: e.target.value, role: "speaker" }]);
              }}
              className={inputClass}
            >
              <option value="">Choose a person…</option>
              {people
                .filter((p) => !v.people.some((x) => x.person_id === p.id))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.headline ? `, ${p.headline}` : ""}
                  </option>
                ))}
            </select>
          </label>
          {!newPerson && (
            <button type="button" className="btn bg-white text-ink" onClick={() => setNewPerson({ name: "", headline: "", role: "speaker" })}>
              <Plus /> New person
            </button>
          )}
        </div>

        {newPerson && (
          <div className="space-y-3 rounded-xl border-2 border-indigo bg-lavender p-4">
            <p className="font-semibold">New person (added to the directory)</p>
            <input
              aria-label="Name"
              placeholder="Full name"
              value={newPerson.name}
              onChange={(e) => setNewPerson({ ...newPerson, name: e.target.value })}
              className={inputClass}
            />
            <input
              aria-label="Title or headline"
              placeholder="Title / headline (optional)"
              value={newPerson.headline}
              onChange={(e) => setNewPerson({ ...newPerson, headline: e.target.value })}
              className={inputClass}
            />
            <select
              aria-label="Role at this event"
              value={newPerson.role}
              onChange={(e) => setNewPerson({ ...newPerson, role: e.target.value as PersonRole })}
              className={inputClass}
            >
              {PERSON_ROLES.map((r) => (
                <option key={r} value={r}>
                  {roleLabels[r]}
                </option>
              ))}
            </select>
            {personError && <p className="text-sm font-semibold text-magenta">{personError}</p>}
            <div className="flex gap-3">
              <button type="button" className="btn bg-indigo text-white" onClick={addNewPerson}>
                Add
              </button>
              <button type="button" className="min-h-11 px-2 font-semibold" onClick={() => setNewPerson(null)}>
                Cancel
              </button>
            </div>
            <p className="text-sm text-ink/70">Add a photo and bio later from Mentors &amp; speakers.</p>
          </div>
        )}
      </Panel>

      <div id="photos" tabIndex={-1}>
        <Panel title="5. Photos">
          <GalleryUploader
            folder={`events/${v.id}`}
            items={v.images}
            onChange={(images) => set("images", images)}
            coverPath={v.cover_path}
            onCoverChange={(p) => set("cover_path", p)}
            errors={errors}
          />
        </Panel>
      </div>

      <Panel title="6. Numbers">
        <p className="-mt-2 text-sm text-ink/70">Counts only, never names. Leave blank if you don&apos;t know.</p>
        <div className="grid gap-5 sm:grid-cols-2">
          {(
            [
              ["attendee_count", "Attendees", "How many people came."],
              ["registrations_count", "Registrations", "How many signed up."],
              ["schools_represented", "Schools represented", "How many different schools attended."],
              ["feedback_score", "Feedback score", "Average out of 10, e.g. 8.6."],
            ] as const
          ).map(([name, label, help]) => (
            <FieldShell key={name} id={`f-${name}`} label={label} help={help} error={errors[name]}>
              <input
                {...field(name)}
                inputMode={name === "feedback_score" ? "decimal" : "numeric"}
                value={v[name]}
                onChange={(e) => set(name, e.target.value)}
                className={`${inputClass} max-w-40`}
              />
            </FieldShell>
          ))}
        </div>
      </Panel>

      <SaveBar
        status={v.status}
        pending={pending}
        onSave={save}
        previewHref={v.isNew ? null : `/admin/preview/events/${v.id}`}
        message={message}
        error={formError}
      />
    </form>
  );
}
