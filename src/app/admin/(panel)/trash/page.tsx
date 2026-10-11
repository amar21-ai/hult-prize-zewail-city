import Link from "next/link";
import { PageHeader } from "@/components/admin/form-controls";
import { TrashActions } from "@/components/admin/row-actions";
import { TRASHABLE } from "@/lib/admin/resources";
import { requireStaff } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata = { title: "Trash" };

const DAY = 24 * 60 * 60 * 1000;

export default async function TrashPage() {
  const profile = await requireStaff();
  const supabase = await createSupabaseServerClient();

  const results = await Promise.all(
    Object.entries(TRASHABLE).map(async ([table, meta]) => {
      const { data } = await supabase
        .from(table)
        .select(`id, ${meta.titleField}, deleted_at, created_by`)
        .not("deleted_at", "is", null)
        .order("deleted_at", { ascending: false });
      return ((data ?? []) as unknown as Record<string, string | null>[]).map((r) => ({
        table,
        id: r.id as string,
        title: (r[meta.titleField] as string) ?? "Untitled",
        type: meta.label,
        deletedAt: r.deleted_at as string,
        createdBy: r.created_by,
        editPath: meta.editPath(r.id as string),
      }));
    }),
  );
  const items = results.flat().sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
  const isAdmin = profile.role === "admin";

  return (
    <>
      <PageHeader
        title="Trash"
        intro={`Deleted items stay here for 30 days, then they're removed for good.${isAdmin ? " Admins can delete permanently right away." : " Editors can restore items they created."}`}
      />
      {items.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-ink/40 bg-white p-10 text-center">
          <p className="text-lg font-semibold">The trash is empty.</p>
        </div>
      ) : (
        <ul className="divide-y-2 divide-lavender overflow-hidden rounded-2xl border-2 border-ink bg-white">
          {items.map((item) => {
            const daysLeft = Math.max(0, 30 - Math.floor((Date.now() - new Date(item.deletedAt).getTime()) / DAY));
            const canRestore = isAdmin || item.createdBy === profile.id;
            return (
              <li key={`${item.table}-${item.id}`} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <Link href={item.editPath} className="text-lg font-bold hover:underline">
                    {item.title}
                  </Link>
                  <span className="mt-0.5 block text-sm text-ink/70">
                    {item.type} · removed for good in {daysLeft} {daysLeft === 1 ? "day" : "days"}
                  </span>
                </div>
                {canRestore && <TrashActions table={item.table} id={item.id} canDeleteForever={isAdmin} />}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
