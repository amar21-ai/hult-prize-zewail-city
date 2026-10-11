import type { Metadata } from "next";
import { Plus } from "@/components/icons";
import { EmptyState } from "@/components/site/empty-state";
import { SectionHeading } from "@/components/site/section-heading";
import { ButtonLink } from "@/components/ui/button";
import { Stamp } from "@/components/ui/stamp";
import { getBoard, getCurrentSeason } from "@/lib/data/public";
import { getDictionary } from "@/lib/i18n";
import { BoardBrowser } from "./board-browser";

const t = getDictionary();

export const revalidate = 3600;
export const metadata: Metadata = { title: t.findTeam.title, description: t.findTeam.intro };

export default async function FindATeamPage() {
  const season = await getCurrentSeason();
  const posts = season ? await getBoard(season.id) : [];
  const open = season?.team_board_open ?? false;

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
      {season && <Stamp tone="magenta">{`${t.season.label} ${season.name}`}</Stamp>}
      <div className="mt-5 flex flex-wrap items-end justify-between gap-6">
        <div>
          <SectionHeading as="h1">{t.findTeam.title}</SectionHeading>
          <p className="mt-4 max-w-2xl text-xl">{t.findTeam.intro}</p>
        </div>
        {open && (
          <ButtonLink href="/find-a-team/join" className="text-lg">
            <Plus /> {t.findTeam.cta}
          </ButtonLink>
        )}
      </div>

      {!open && <p className="mt-10 rounded-[var(--radius)] border-[3px] border-dashed border-indigo p-5 text-lg font-bold">{t.findTeam.closed}</p>}

      <div className="mt-12">
        {posts.length === 0 ? (
          open && <EmptyState title={t.findTeam.empty} />
        ) : (
          <BoardBrowser
            posts={posts}
            labels={{
              kinds: t.findTeam.kinds,
              all: t.findTeam.filterAll,
              search: t.findTeam.search,
              lookingFor: t.findTeam.lookingFor,
              contactRelay: t.findTeam.contactRelay,
              contactLinkedin: t.findTeam.contactLinkedin,
              contactInstagram: t.findTeam.contactInstagram,
              emptyFiltered: t.findTeam.emptyFiltered,
              count: t.findTeam.count,
            }}
          />
        )}
      </div>
    </div>
  );
}
