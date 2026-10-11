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
  searchParams: Promise<{ season?: string; created?: string }>;
}) {
  const [{ resource: key, id }, { season: seasonSlug, created }] = await Promise.all([params, searchParams]);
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
  } else {
    const { season } = await resolveSeason(seasonSlug);
    if (resource.seasonScoped && season) initial.season_id = season.id;
    if (resource.hasStatus) initial.status = "draft";
    if (resource.key === "pages") initial.blocks = [];
  }

  const options = await getRelationOptions((initial.season_id as string) ?? null);
  const title = isNew ? `Add ${resource.singular.toLowerCase()}` : String(initial[resource.titleField] ?? resource.singular);
  const previewHref = !isNew && resource.key === "pages" ? `/admin/preview/pages/${id}` : null;
  const trashed = Boolean(initial.deleted_at);

  return (
    <div className="max-w-3xl">
      <Link href={`/admin/${key}`} className="mb-3 inline-flex min-h-11 items-center gap-1.5 font-semibold text-indigo">
        <ArrowLeft size={20} /> {resource.plural}
      </Link>
      <PageHeader title={title} />
      {created && <Notice className="mb-5">Created. Keep editing, or go back to the list.</Notice>}
      {trashed && (
        <Notice tone="warn" className="mb-5">
          This item is in the Trash. Restore it from the Trash page to show it again.
        </Notice>
      )}
      <ResourceForm resourceKey={key} id={isNew ? null : id} initial={initial} relationOptions={options} previewHref={previewHref} />
    </div>
  );
}
