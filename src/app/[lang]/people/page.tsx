import type { Metadata } from "next";
import Image from "next/image";
import { EmptyState } from "@/components/site/empty-state";
import { SectionHeading } from "@/components/site/section-heading";
import { getPeople } from "@/lib/data/public";
import { getDictionary, langFrom } from "@/lib/i18n";
import { personRoleLabel } from "@/lib/labels";
import { mediaUrl } from "@/lib/media";
import type { PersonRole } from "@/lib/types";


export const revalidate = 3600;
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const t = getDictionary(await langFrom(params));
  return { title: t.people.title, description: t.people.intro };
}

const TONES = ["bg-pink", "bg-lavender", "bg-indigo"];

export default async function PeoplePage({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await langFrom(params);
  const t = getDictionary(lang);
  const people = await getPeople();

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
      <SectionHeading as="h1">{t.people.title}</SectionHeading>
      <p className="mt-4 mb-12 max-w-2xl text-xl">{t.people.intro}</p>

      {people.length === 0 ? (
        <EmptyState lang={lang} title={t.people.empty} />
      ) : (
        <ul className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {people.map((p, i) => {
            const photo = mediaUrl(p.photo_path);
            return (
              <li key={p.id} className={i % 4 === 1 ? "lg:mt-10" : i % 4 === 3 ? "lg:mt-5" : ""}>
                <article>
                  <div
                    className={`relative aspect-[4/5] overflow-hidden rounded-[var(--radius)] border-[3px] border-ink shadow-[var(--shadow-hard)] ${TONES[i % 3]}`}
                    style={{ transform: `rotate(${i % 3 === 0 ? -1 : i % 3 === 1 ? 1 : 0}deg)` }}
                  >
                    {photo ? (
                      <Image src={photo} alt={p.photo_alt ?? ""} fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
                    ) : (
                      <span aria-hidden="true" className={`absolute inset-0 grid place-items-center font-display text-7xl font-extrabold ${i % 3 === 2 ? "text-pink" : "text-indigo"}`}>
                        {p.name.charAt(0)}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-4 text-xl font-extrabold text-indigo">{p.name}</h2>
                  {p.headline && <p className="text-ink/80">{p.headline}</p>}
                  {p.roles.length > 0 && (
                    <p className="mt-2 flex flex-wrap gap-1.5">
                      {p.roles.map((r) => (
                        <span key={r} className="rounded-md bg-lavender px-2 py-0.5 text-xs font-bold tracking-wide text-indigo uppercase">
                          {personRoleLabel(r as PersonRole, lang)}
                        </span>
                      ))}
                    </p>
                  )}
                  {p.bio && <p className="mt-2 text-sm text-ink/80">{p.bio}</p>}
                  {p.link && (
                    <a href={p.link} target="_blank" rel="noopener noreferrer nofollow" className="mt-1 inline-flex min-h-11 items-center font-bold text-magenta underline underline-offset-4">
                      {t.people.visit}
                    </a>
                  )}
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
