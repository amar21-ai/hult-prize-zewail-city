import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "@/components/icons";
import { getCurrentSeason } from "@/lib/data/public";
import { getDictionary } from "@/lib/i18n";
import { JoinForm } from "./join-form";

const t = getDictionary();

export const revalidate = 3600;
export const metadata: Metadata = { title: t.findTeam.join.title, description: t.findTeam.join.intro };

export default async function JoinPage() {
  const season = await getCurrentSeason();
  const open = season?.team_board_open ?? false;

  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 sm:px-6 sm:pt-10">
      <Link href="/find-a-team" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-indigo hover:text-magenta">
        <ArrowLeft size={20} /> {t.findTeam.title}
      </Link>
      <h1 className="mt-4 text-[clamp(2.5rem,8vw,5rem)] font-extrabold text-indigo">{t.findTeam.join.title}</h1>
      <p className="mt-3 mb-10 text-xl">{t.findTeam.join.intro}</p>
      <JoinForm t={t.findTeam} boardOpen={open} />
    </div>
  );
}
