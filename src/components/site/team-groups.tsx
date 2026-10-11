import Image from "next/image";
import type { TeamGroup } from "@/lib/data/public";
import { getDictionary, type Locale } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import type { BoardMember } from "@/lib/types";


const AVATAR_TONES = ["bg-pink", "bg-lavender", "bg-white"];

function MemberCard({ m, featured, index, lang }: { m: BoardMember; featured: boolean; index: number; lang: Locale }) {
  const t = getDictionary(lang);
  const photo = mediaUrl(m.photo_path);
  return (
    <article className={`sticker h-full overflow-hidden ${featured ? "bg-white" : "bg-white"}`} style={{ transform: `rotate(${index % 3 === 1 ? 1 : index % 3 === 2 ? -0.8 : 0}deg)` }}>
      <div className={`relative border-b-[3px] border-ink ${featured ? "aspect-[4/5]" : "aspect-square"} ${AVATAR_TONES[index % 3]}`}>
        {photo ? (
          <Image src={photo} alt={m.photo_alt ?? ""} fill sizes={featured ? "(min-width: 768px) 33vw, 100vw" : "(min-width: 1024px) 20vw, 50vw"} className="object-cover" />
        ) : (
          <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-display text-7xl font-extrabold text-indigo">
            {m.name
              .split(" ")
              .slice(0, 2)
              .map((w) => w.charAt(0))
              .join("")}
          </span>
        )}
        {m.is_lead && (
          <span className="stamp absolute start-3 top-3 bg-magenta text-white" style={{ transform: "rotate(-4deg)" }}>
            {t.team.head}
          </span>
        )}
      </div>
      <div className="p-4">
        <h3 className={`font-extrabold text-indigo ${featured ? "text-2xl" : "text-lg"}`}>{m.name}</h3>
        <p className="font-semibold text-magenta">{m.role_title}</p>
        {m.bio && <p className="mt-2 text-sm text-ink/80">{m.bio}</p>}
      </div>
    </article>
  );
}

/** Board members as cards grouped by committee. No org chart, on purpose. */
export function TeamGroups({ groups, lang = "en" }: { groups: TeamGroup[]; lang?: Locale }) {
  const t = getDictionary(lang);
  return (
    <div className="space-y-20">
      {groups.map((g) => {
        const isLeadership = !g.committee;
        return (
          <section key={g.committee?.id ?? "leadership"} aria-labelledby={`c-${g.committee?.id ?? "lead"}`}>
            <div className="grid gap-6 lg:grid-cols-[1fr_2.2fr]">
              <div>
                <h2 id={`c-${g.committee?.id ?? "lead"}`} className="text-3xl font-extrabold text-indigo sm:text-4xl">
                  {g.committee?.name ?? t.team.leadership}
                </h2>
                {g.committee?.description && <p className="mt-3 text-lg">{g.committee.description}</p>}
                {g.committee?.requirements && (
                  <p className="mt-4 rounded-xl border-2 border-dashed border-indigo p-3">
                    <span className="block text-xs font-extrabold tracking-[0.12em] text-magenta uppercase">{t.team.lookingFor}</span>
                    {g.committee.requirements}
                  </p>
                )}
              </div>
              {g.members.length > 0 && (
                <ul className={`grid gap-5 ${isLeadership ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-2 md:grid-cols-3 lg:grid-cols-4"}`}>
                  {g.members.map((m, i) => (
                    <li key={m.id} className={isLeadership && i === 0 ? "sm:row-span-2" : ""}>
                      <MemberCard m={m} featured={isLeadership} index={i} lang={lang} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
