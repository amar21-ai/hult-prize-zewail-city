import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "@/components/icons";
import { getSeekerById } from "@/lib/data/public";
import { getDictionary, localePath, langFrom } from "@/lib/i18n";
import { MessageForm } from "./message-form";


export const revalidate = 3600;
export const metadata: Metadata = { robots: { index: false } };

export default async function MessageSeekerPage({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const lang = await langFrom(params);
  const t = getDictionary(lang);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const seeker = await getSeekerById(id);
  if (!seeker || seeker.contact_method !== "relay") notFound();
  const m = t.findTeam.message;

  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 sm:px-6 sm:pt-10">
      <Link href={localePath(lang, "/find-a-team")} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-indigo hover:text-magenta">
        <ArrowLeft size={20} /> {m.back}
      </Link>
      <h1 className="mt-4 text-[clamp(2.25rem,7vw,4.5rem)] font-extrabold text-indigo">{m.title.replace("{name}", seeker.display_name)}</h1>
      <div className="sticker mt-6 mb-8 bg-lavender p-5">
        <p className="text-xs font-extrabold tracking-[0.12em] text-indigo uppercase">{t.findTeam.lookingFor}</p>
        <p className="mt-1 text-lg">{seeker.looking_for}</p>
      </div>
      <p className="mb-6 text-lg">{m.intro}</p>
      <MessageForm lang={lang} seekerId={seeker.id} seekerName={seeker.display_name} t={m} />
    </div>
  );
}
