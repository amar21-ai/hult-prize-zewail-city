import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { EmptyState } from "@/components/site/empty-state";
import { NewsCover, NewsCta } from "@/components/site/news-article";
import { SectionHeading } from "@/components/site/section-heading";
import { getAnnouncements } from "@/lib/data/public";
import { formatDate } from "@/lib/format";
import { getDictionary, localePath, langFrom } from "@/lib/i18n";
import { allInLang } from "@/lib/i18n/content";
import { excerpt } from "@/lib/text";


export const revalidate = 3600;
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const t = getDictionary(await langFrom(params));
  return { title: t.news.title, description: t.news.intro };
}

export default async function NewsPage({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await langFrom(params);
  const t = getDictionary(lang);
  const posts = allInLang(lang, await getAnnouncements());
  const [first, ...rest] = posts;

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
      <SectionHeading as="h1">{t.news.title}</SectionHeading>
      <p className="mt-4 mb-12 max-w-2xl text-xl">{t.news.intro}</p>
      {!first ? (
        <EmptyState lang={lang} title={t.news.empty} />
      ) : (
        <>
          <article
            className={`sticker grid items-center gap-6 bg-indigo p-5 text-white sm:gap-10 sm:p-8 ${first.cover_path ? "sm:grid-cols-[minmax(0,15rem)_1fr]" : ""}`}
          >
            {first.cover_path && (
              <Link href={localePath(lang, `/news/${first.slug}`)} tabIndex={-1} aria-hidden="true" className="mx-auto block w-full max-w-60 overflow-hidden rounded-xl border-[3px] border-ink bg-white">
                <NewsCover post={first} sizes="240px" priority />
              </Link>
            )}
            <div>
              <time dateTime={first.published_at ?? first.created_at} className="stamp text-pink">
                {formatDate(first.published_at ?? first.created_at, {}, lang)}
              </time>
              <h2 dir="auto" className="mt-4 max-w-4xl text-[clamp(1.75rem,4vw,3rem)] font-extrabold">
                <Link href={localePath(lang, `/news/${first.slug}`)} className="hover:underline">
                  {first.title}
                </Link>
              </h2>
              {first.body && <p dir="auto" className="mt-3 max-w-2xl text-lg text-white/90">{excerpt(first.body, 200)}</p>}
              {/* Read more and the post's own button side by side. */}
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                {first.cta_url && <NewsCta post={first} lang={lang} />}
                <Link href={localePath(lang, `/news/${first.slug}`)} className="inline-flex min-h-11 items-center gap-2 font-bold text-pink hover:underline">
                  {t.news.readMore} <ArrowRight />
                </Link>
              </div>
            </div>
          </article>
          {rest.length > 0 && (
            <ul className="mt-10 divide-y-[3px] divide-ink border-y-[3px] border-ink">
              {rest.map((p) => (
                <li key={p.id}>
                  <Link href={localePath(lang, `/news/${p.slug}`)} className="group grid gap-2 py-6 sm:grid-cols-[12rem_1fr] sm:gap-8">
                    <div>
                      <time dateTime={p.published_at ?? p.created_at} className="font-bold text-magenta">
                        {formatDate(p.published_at ?? p.created_at, {}, lang)}
                      </time>
                      {p.cover_path && (
                        <div className="mt-3 w-32 overflow-hidden rounded-lg border-2 border-ink bg-white sm:w-full">
                          <NewsCover post={p} sizes="192px" />
                        </div>
                      )}
                    </div>
                    <div>
                      <h2 dir="auto" className="text-2xl font-extrabold text-indigo group-hover:underline sm:text-3xl">{p.title}</h2>
                      {p.body && <p dir="auto" className="mt-2 max-w-3xl text-ink/80">{excerpt(p.body, 180)}</p>}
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
