import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "@/components/icons";
import { Notice, PageHeader } from "@/components/admin/form-controls";
import { ResourceForm } from "@/components/admin/resource-form";
import { getResource } from "@/lib/admin/resources";
import { getRelationOptions, resolveSeason } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f-]{36}$/i;

export default async function ResourceEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string; id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [{ resource: key, id }, query] = await Promise.all([params, searchParams]);
  const { season: seasonSlug, created } = query;
  const resource = getResource(key);
  if (!resource) notFound();
  await requireStaff();

  const isNew = id === "new";
  if (!isNew && !UUID_RE.test(id)) notFound();

  let initial: Record<string, unknown> = {};
  if (!isNew) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.from(resource.table).select("*").eq("id", id).maybeSingle();
    if (!data) notFound();
    initial = data;
    for (const field of resource.fields) {
      if (field.type !== "gallery") continue;
      const { data: rows } = await supabase.from(field.table).select("*").eq(field.foreignKey, id).order("sort_order");
      initial[field.name] = (rows ?? []).map((r) => ({
        key: r.id,
        id: r.id,
        path: r.path,
        width: r.width,
        height: r.height,
        alt: r.alt,
        caption: r.caption ?? "",
        show_publicly: true,
      }));
    }
  } else {
    const { season } = await resolveSeason(seasonSlug);
    if (resource.seasonScoped && season) initial.season_id = season.id;
    if (resource.hasStatus) initial.status = "draft";
    // "Add another" carries the season, committee etc. over from the item just saved.
    for (const field of resource.fields) {
      const v = query[field.name];
      if (field.type === "relation" && v && UUID_RE.test(v)) initial[field.name] = v;
    }
    for (const field of resource.fields) {
      if (field.type === "blocks" || field.type === "links" || field.type === "gallery") initial[field.name] = [];
    }
  }

  const options = await getRelationOptions((initial.season_id as string) ?? null);
  const title = isNew ? `Add ${resource.singular.toLowerCase()}` : String(initial[resource.titleField] ?? resource.singular);
  const previewHref = !isNew && ["pages", "startups", "news"].includes(resource.key) ? `/admin/preview/${resource.key}/${id}` : null;
  const trashed = Boolean(initial.deleted_at);

  return (
    <div className="max-w-3xl">
      <Link href={`/admin/${key}`} className="mb-3 inline-flex min-h-11 items-center gap-1.5 font-semibold text-indigo">
        <ArrowLeft size={20} /> {resource.plural}
      </Link>
      <PageHeader title={title} />
      {created && <Notice className="mb-5">Saved. Keep editing, add another, or go back to the list.</Notice>}
      {trashed && (
        <Notice tone="warn" className="mb-5">
          This item is in the Trash. Restore it from the Trash page to show it again.
        </Notice>
      )}
      {/* Keyed so "Add another" always starts from an empty form. */}
      <ResourceForm
        key={isNew ? `new?${new URLSearchParams(query as Record<string, string>)}` : id}
        resourceKey={key}
        id={isNew ? null : id}
        initial={initial}
        relationOptions={options}
        previewHref={previewHref}
        justCreated={Boolean(created)}
      />
    </div>
  );
}
