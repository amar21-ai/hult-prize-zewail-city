import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "@/components/icons";
import { Notice, PageHeader } from "@/components/admin/form-controls";
import { getAdminSeasons } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/auth";
import { toCairoLocalInput } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { EventImage, EventRow, PersonRole } from "@/lib/types";
import { EventForm, type EventFormInitial } from "../event-form";

const t = getDictionary();
const UUID_RE = /^[0-9a-f-]{36}$/i;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: (await params).id === "new" ? "Add event" : "Edit event" };
}

export default async function EventEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; season?: string }>;
}) {
  const [{ id }, { created, season: seasonSlug }] = await Promise.all([params, searchParams]);
  await requireStaff();
  const isNew = id === "new";
  if (!isNew && !UUID_RE.test(id)) notFound();

  const supabase = await createSupabaseServerClient();
  const [seasons, { data: people }] = await Promise.all([
    getAdminSeasons(),
    supabase.from("people").select("id, name, headline").is("deleted_at", null).order("name"),
  ]);

  let initial: EventFormInitial;
  let trashed = false;

  if (isNew) {
    const season = seasons.find((s) => s.slug === seasonSlug) ?? seasons.find((s) => s.is_current) ?? seasons[0];
    initial = {
      id: crypto.randomUUID(),
      isNew: true,
      season_id: season?.id ?? "",
      type: "",
      title: "",
      date: "",
      location: "",
      summary: "",
      points_covered: [],
      attendee_count: "",
      registrations_count: "",
      schools_represented: "",
      feedback_score: "",
      status: "draft",
      images: [],
      cover_path: null,
      people: [],
    };
  } else {
    const { data } = await supabase
      .from("events")
      .select("*, images:event_images!event_images_event_id_fkey(*), people:event_people(person_id, role, sort_order)")
      .eq("id", id)
      .maybeSingle();
    if (!data) notFound();
    const e = data as EventRow & {
      images: EventImage[];
      people: { person_id: string; role: PersonRole; sort_order: number }[];
    };
    trashed = Boolean(e.deleted_at);
    const images = [...e.images].sort((a, b) => a.sort_order - b.sort_order);
    const str = (n: number | null) => (n === null || n === undefined ? "" : String(n));
    initial = {
      id: e.id,
      isNew: false,
      season_id: e.season_id,
      type: e.type,
      title: e.title,
      date: toCairoLocalInput(e.date),
      location: e.location ?? "",
      summary: e.summary ?? "",
      points_covered: e.points_covered ?? [],
      attendee_count: str(e.attendee_count),
      registrations_count: str(e.registrations_count),
      schools_represented: str(e.schools_represented),
      feedback_score: str(e.feedback_score),
      status: e.status,
      images: images.map((img) => ({
        key: img.id,
        id: img.id,
        path: img.path,
        width: img.width,
        height: img.height,
        alt: img.alt,
        caption: img.caption ?? "",
        show_publicly: img.show_publicly,
      })),
      cover_path: images.find((i) => i.id === e.cover_image_id)?.path ?? null,
      people: [...e.people].sort((a, b) => a.sort_order - b.sort_order).map(({ person_id, role }) => ({ person_id, role })),
    };
  }

  return (
    <div className="max-w-3xl">
      <Link href="/admin/events" className="mb-3 inline-flex min-h-11 items-center gap-1.5 font-semibold text-indigo">
        <ArrowLeft size={20} /> Events
      </Link>
      <PageHeader title={isNew ? "Add an event" : initial.title} intro={isNew ? "Fill in what you know now. You can come back and add photos and numbers later." : undefined} />
      {created && <Notice className="mb-5">Saved. Keep adding details, or preview it before publishing.</Notice>}
      {trashed && (
        <Notice tone="warn" className="mb-5">
          This event is in the Trash. Restore it from the Trash page to show it again.
        </Notice>
      )}
      <EventForm
        initial={initial}
        seasons={seasons.map((s) => ({ value: s.id, label: s.is_current ? `${s.name} (current)` : s.name }))}
        people={people ?? []}
        typeLabels={t.eventTypes}
        roleLabels={t.personRoles}
      />
    </div>
  );
}
