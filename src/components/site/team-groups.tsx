import Image from "next/image";
import type { TeamGroup } from "@/lib/data/public";
import { getDictionary, type Locale } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import type { BoardMember } from "@/lib/types";
import { FitWidth } from "./fit-width";

function initials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w.charAt(0))
    .join("");
}

const CARD = {
  top: { box: "h-64 w-48 px-3 py-4", photo: "size-24", px: "96px", name: "mt-3 text-lg", role: "text-sm" },
  md: { box: "h-60 w-40 px-3 py-4", photo: "size-20", px: "80px", name: "mt-3 text-base", role: "text-sm" },
  sm: { box: "h-52 w-32 px-1.5 py-3", photo: "size-16", px: "64px", name: "mt-2 text-sm", role: "text-xs" },
};

/** One person in the chart. Cards of the same level have the same size, whatever their text. */
function OrgCard({ m, size = "md" }: { m: BoardMember; size?: keyof typeof CARD }) {
  const photo = mediaUrl(m.photo_path);
  const c = CARD[size];
  return (
    <div className={`sticker flex flex-col items-center text-center ${c.box}`}>
      <div className={`relative shrink-0 overflow-hidden rounded-full border-[3px] border-ink bg-lavender ${c.photo}`}>
        {photo ? (
          <Image src={photo} alt="" fill sizes={c.px} className="object-cover" />
        ) : (
          <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-display text-2xl font-extrabold text-indigo">
            {initials(m.name)}
          </span>
        )}
      </div>
      <p dir="auto" className={`line-clamp-2 leading-tight font-extrabold text-indigo ${c.name}`}>
        {m.name}
      </p>
      <p dir="auto" className={`mt-1 line-clamp-3 leading-snug font-semibold text-magenta ${c.role}`}>
        {m.role_title}
      </p>
    </div>
  );
}

/**
 * The board as an org chart: director, then deputies, then one branch per
 * committee (its head on top, the other members below). Members without a
 * committee are the leadership; their order comes from the Order field.
 */
export function TeamGroups({ groups, lang = "en", headingLevel = 2 }: { groups: TeamGroup[]; lang?: Locale; headingLevel?: 2 | 3 }) {
  const t = getDictionary(lang);
  const H = `h${headingLevel}` as "h2";
  const Sub = `h${headingLevel + 1}` as "h3";

  const leaders = groups.find((g) => !g.committee)?.members ?? [];
  const [director, ...deputies] = leaders;
  const branches = groups
    .filter((g) => g.committee && g.members.length > 0)
    .map((g) => {
      const head = g.members.find((m) => m.is_lead);
      return { committee: g.committee!, head, rest: g.members.filter((m) => m !== head) };
    });
  const described = groups.filter((g) => g.committee && (g.committee.description || g.committee.requirements));

  return (
    <div className="space-y-20">
      {/* Wide screens: the chart may use almost the whole window, not just the text column. */}
      <div
        className="-mx-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-[calc(50%-50vw+1rem)]"
        role="group"
        aria-label={t.team.chartLabel}
      >
        <FitWidth className="mx-auto flex w-full flex-col items-center lg:w-max">
          {director && <OrgCard m={director} size="top" />}

          {deputies.length > 0 && (
            <>
              <div className="org-stem" />
              <ul className="org-row flex flex-wrap justify-center gap-4 lg:flex-nowrap lg:gap-0">
                {deputies.map((m) => (
                  <li key={m.id}>
                    <OrgCard m={m} />
                  </li>
                ))}
              </ul>
            </>
          )}

          {branches.length > 0 && (
            <>
              {director && <div className="org-stem hidden lg:block" />}
              <ul className={`org-row grid w-full justify-items-center gap-x-6 gap-y-14 md:grid-cols-2 lg:flex lg:w-auto lg:justify-center lg:gap-0 ${director ? "mt-12 lg:mt-0" : ""}`}>
                {branches.map(({ committee, head, rest }) => (
                  <li key={committee.id} className="flex flex-col items-center">
                    {head ? <OrgCard m={head} /> : <p className="stamp bg-indigo text-white">{committee.name}</p>}
                    {rest.length > 0 && (
                      <>
                        {/* Members side by side under their head, joined by a bracket on wide screens. */}
                        <div className="org-stem" />
                        <ul className="org-row org-row-tight flex flex-wrap justify-center gap-3 lg:flex-nowrap lg:gap-0">
                          {rest.map((m) => (
                            <li key={m.id}>
                              <OrgCard m={m} size="sm" />
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </FitWidth>
      </div>

      {described.length > 0 && (
        <section aria-labelledby="committees-heading">
          <H id="committees-heading" className="text-3xl font-extrabold text-indigo sm:text-4xl">
            {t.team.committees}
          </H>
          <ul className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {described.map(({ committee: c }) => (
              <li key={c!.id} className="sticker p-5">
                <Sub className="text-xl font-extrabold text-indigo" dir="auto">
                  {c!.name}
                </Sub>
                {c!.description && (
                  <p className="mt-2" dir="auto">
                    {c!.description}
                  </p>
                )}
                {c!.requirements && (
                  <p className="mt-4 rounded-xl border-2 border-dashed border-indigo p-3">
                    <span className="block text-xs font-extrabold tracking-[0.12em] text-magenta uppercase">{t.team.lookingFor}</span>
                    <span dir="auto">{c!.requirements}</span>
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
