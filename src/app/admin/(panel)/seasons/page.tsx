import Link from "next/link";
import { Plus } from "@/components/icons";
import { PageHeader } from "@/components/admin/form-controls";
import { ButtonLink } from "@/components/ui/button";
import { requireStaff } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Season } from "@/lib/types";
import { MakeCurrentButton } from "./season-forms";

export const metadata = { title: "Seasons" };

export default async function SeasonsPage() {
  const profile = await requireStaff();
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("seasons").select("*, events(count)").order("name", { ascending: false });
  const seasons = (data ?? []) as (Season & { events: { count: number }[] })[];
  const isAdmin = profile.role === "admin";

  return (
    <>
      <PageHeader
        title="Seasons"
        intro="Everything on the site belongs to a season. The current season is what visitors see first; older ones stay in the archive."
        actions={
          isAdmin && (
            <ButtonLink href="/admin/seasons/new">
              <Plus /> New season
            </ButtonLink>
          )
        }
      />
      <ul className="divide-y-2 divide-lavender overflow-hidden rounded-2xl border-2 border-ink bg-white">
        {seasons.map((s) => (
          <li key={s.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
            <Link href={`/admin/seasons/${s.id}`} className="min-w-0 flex-1 hover:underline">
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-bold">{s.name}</span>
                {s.is_current && (
                  <span className="rounded-md bg-magenta px-2 py-0.5 text-xs font-bold uppercase text-white">Current</span>
                )}
              </span>
              <span className="mt-0.5 block text-sm text-ink/70">
                {[
                  s.start_date && `${formatDate(s.start_date)} – ${formatDate(s.end_date) ?? "…"}`,
                  `${s.events[0]?.count ?? 0} events`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </Link>
            <div className="flex gap-2">
              <Link href={`/admin/seasons/${s.id}`} className="btn bg-white text-ink">
                Numbers &amp; details
              </Link>
              {isAdmin && !s.is_current && <MakeCurrentButton seasonId={s.id} name={s.name} />}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
