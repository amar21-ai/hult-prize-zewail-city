import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { EmptyState } from "@/components/site/empty-state";
import { SectionHeading } from "@/components/site/section-heading";
import { getAnnouncements } from "@/lib/data/public";
import { formatDate } from "@/lib/format";
import { getDictionary, localePath, langFrom } from "@/lib/i18n";
import { excerpt } from "@/lib/text";


export const revalidate = 3600;
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const t = getDictionary(await langFrom(params));
  return { title: t.news.title, description: t.news.intro };
}

export default async function NewsPage({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await langFrom(params);
  const t = getDictionary(lang);
  const posts = await getAnnouncements();
  const [first, ...rest] = posts;

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
      <SectionHeading as="h1">{t.news.title}</SectionHeading>
      <p className="mt-4 mb-12 max-w-2xl text-xl">{t.news.intro}</p>
      {!first ? (
        <EmptyState lang={lang} title={t.news.empty} />
      ) : (
        <>
          <Link href={localePath(lang, `/news/${first.slug}`)} className="sticker group block bg-indigo p-6 text-white transition-transform hover:-translate-y-1 sm:p-10">
            <time dateTime={first.published_at ?? first.created_at} className="stamp text-pink">
              {formatDate(first.published_at ?? first.created_at, {}, lang)}
            </time>
            <h2 className="mt-5 max-w-4xl text-[clamp(2rem,6vw,4rem)] font-extrabold group-hover:underline">{first.title}</h2>
            {first.body && <p className="mt-4 max-w-2xl text-lg text-white/90">{excerpt(first.body, 260)}</p>}
            <span className="mt-6 inline-flex items-center gap-2 font-bold text-pink">
              {t.news.readMore} <ArrowRight />
            </span>
          </Link>
          {rest.length > 0 && (
            <ul className="mt-10 divide-y-[3px] divide-ink border-y-[3px] border-ink">
              {rest.map((p) => (
                <li key={p.id}>
                  <Link href={localePath(lang, `/news/${p.slug}`)} className="group grid gap-2 py-6 sm:grid-cols-[12rem_1fr] sm:gap-8">
                    <time dateTime={p.published_at ?? p.created_at} className="font-bold text-magenta">
                      {formatDate(p.published_at ?? p.created_at, {}, lang)}
                    </time>
                    <div>
                      <h2 className="text-2xl font-extrabold text-indigo group-hover:underline sm:text-3xl">{p.title}</h2>
                      {p.body && <p className="mt-2 max-w-3xl text-ink/80">{excerpt(p.body, 180)}</p>}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
