import { notFound } from "next/navigation";
import { StartupDetail } from "@/components/site/startup-detail";
import { getStartupById } from "@/lib/data/public";
import { getDictionary } from "@/lib/i18n";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const t = getDictionary();

export const dynamic = "force-dynamic";

export default async function StartupPreview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const startup = await getStartupById(id, supabase);
  if (!startup) notFound();
  return (
    <>
      {!startup.show_publicly && (
        <p role="alert" className="mx-auto mt-4 max-w-7xl px-4 font-bold text-magenta sm:px-6">
          {t.preview.draft}: the team&apos;s consent box isn&apos;t ticked yet.
        </p>
      )}
      <StartupDetail startup={startup} />
    </>
  );
}
