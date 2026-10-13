import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "@/components/icons";
import { getPeopleSlugs, getPersonBySlug } from "@/lib/data/public";
import { formatDate } from "@/lib/format";
import { getDictionary, langFrom, localePath } from "@/lib/i18n";
import { personRoleLabel } from "@/lib/labels";
import { mediaUrl } from "@/lib/media";
import { excerpt } from "@/lib/text";

export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getPeopleSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const p = await getPersonBySlug((await params).slug);
  if (!p) return {};
  const photo = mediaUrl(p.photo_path);
  return {
    title: p.name,
    description: p.headline ?? (p.bio ? excerpt(p.bio, 160) : undefined),
    openGraph: photo ? { images: [{ url: photo, alt: p.name }] } : undefined,
  };
}

export default async function PersonPage({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const lang = await langFrom(params);
  const t = getDictionary(lang);
  const p = await getPersonBySlug((await params).slug);
  if (!p) notFound();
  const photo = mediaUrl(p.photo_path);

  return (
    <article className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 sm:pt-10">
      <Link href={localePath(lang, "/people")} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-indigo hover:text-magenta">
        <ArrowLeft size={20} /> {t.people.back}
      </Link>

      <div className="mt-6 grid items-start gap-8 md:grid-cols-[minmax(0,18rem)_1fr] md:gap-12">
        <div className="relative mx-auto aspect-[4/5] w-full max-w-72 overflow-hidden rounded-[var(--radius)] border-[3px] border-ink bg-lavender shadow-[var(--shadow-hard)]">
          {photo ? (
            <Image src={photo} alt={p.photo_alt ?? p.name} fill priority sizes="(min-width: 768px) 288px, 80vw" className="object-cover" />
          ) : (
            <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-display text-8xl font-extrabold text-indigo">
              {p.name.charAt(0)}
            </span>
          )}
        </div>

        <div>
          {p.roles.length > 0 && (
            <p className="flex flex-wrap gap-2">
              {p.roles.map((r) => (
                <span key={r} className="stamp text-magenta">
                  {personRoleLabel(r, lang)}
                </span>
              ))}
            </p>
          )}
          <h1 dir="auto" className="mt-4 text-[clamp(2.25rem,6vw,4rem)] leading-none font-extrabold text-indigo">
            {p.name}
          </h1>
          {p.headline && (
            <p dir="auto" className="mt-3 text-xl font-bold text-ink/85 sm:text-2xl">
              {p.headline}
            </p>
          )}
          {p.bio && (
            <p dir="auto" className="mt-6 text-lg leading-relaxed whitespace-pre-line sm:text-xl">
              {p.bio}
            </p>
          )}
          {p.link && (
            <a href={p.link} target="_blank" rel="noopener noreferrer nofollow" className="btn mt-8 bg-magenta text-white">
              {t.people.linkedIn} <ArrowRight size={20} />
              <span className="sr-only">{t.news.opensNewTab}</span>
            </a>
          )}

          {p.events.length > 0 && (
            <section aria-labelledby="took-part" className="mt-12">
              <h2 id="took-part" className="text-2xl font-extrabold text-indigo">
                {t.people.tookPart}
              </h2>
              <ul className="mt-4 divide-y-2 divide-lavender border-y-2 border-lavender">
                {p.events.map((e) => (
                  <li key={`${e.event.slug}-${e.role}`}>
                    <Link href={localePath(lang, `/events/${e.event.slug}`)} className="group flex min-h-14 flex-wrap items-center gap-x-4 gap-y-1 py-3">
                      <span dir="auto" className="font-bold text-indigo group-hover:underline">{e.event.title}</span>
                      <span className="text-sm font-semibold text-magenta uppercase">{personRoleLabel(e.role, lang)}</span>
                      {e.event.date && <span className="text-sm text-ink/70">{formatDate(e.event.date, {}, lang)}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </article>
  );
}
