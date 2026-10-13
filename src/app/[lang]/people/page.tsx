import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { EmptyState } from "@/components/site/empty-state";
import { SectionHeading } from "@/components/site/section-heading";
import { getPeople } from "@/lib/data/public";
import { getDictionary, langFrom, localePath } from "@/lib/i18n";
import { personRoleLabel } from "@/lib/labels";
import { mediaUrl } from "@/lib/media";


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
              <li key={p.id}>
                {/* The whole card opens the person's page: bio, profile link and events. */}
                <Link href={localePath(lang, `/people/${p.slug}`)} className="group block">
                  <div className={`relative aspect-[4/5] overflow-hidden rounded-[var(--radius)] border-[3px] border-ink shadow-[var(--shadow-hard)] transition-transform group-hover:-translate-y-1 ${TONES[i % 3]}`}>
                    {photo ? (
                      <Image src={photo} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
                    ) : (
                      <span aria-hidden="true" className={`absolute inset-0 grid place-items-center font-display text-7xl font-extrabold ${i % 3 === 2 ? "text-pink" : "text-indigo"}`}>
                        {p.name.charAt(0)}
                      </span>
                    )}
                  </div>
                  <h2 dir="auto" className="mt-4 text-xl font-extrabold text-indigo group-hover:underline sm:text-2xl">{p.name}</h2>
                  {p.headline && <p dir="auto" className="mt-1 text-base font-semibold text-ink/85 sm:text-lg">{p.headline}</p>}
                  {p.roles.length > 0 && (
                    <p className="mt-2 flex flex-wrap gap-1.5">
                      {p.roles.map((r) => (
                        <span key={r} className="rounded-md bg-lavender px-2 py-0.5 text-xs font-bold tracking-wide text-indigo uppercase">
                          {personRoleLabel(r, lang)}
                        </span>
                      ))}
                    </p>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
