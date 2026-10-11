import { notFound } from "next/navigation";
import { PageBlocks } from "@/components/site/page-blocks";
import { SectionHeading } from "@/components/site/section-heading";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { PageBlock } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function PagePreview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("pages").select("title, blocks").eq("id", id).maybeSingle();
  if (!data) notFound();
  const blocks = ((data.blocks ?? []) as PageBlock[]).filter((b) => b.heading?.trim() || b.body?.trim());
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
      <SectionHeading as="h1" className="mb-14 max-w-5xl">
        {data.title}
      </SectionHeading>
      <PageBlocks blocks={blocks} />
    </div>
  );
}
