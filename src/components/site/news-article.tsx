import Link from "next/link";
import { ArrowLeft } from "@/components/icons";
import { formatDate } from "@/lib/format";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import type { Announcement } from "@/lib/types";
import { Markdown } from "./markdown";


export function NewsArticle({ post, lang = "en" }: { post: Announcement; lang?: Locale }) {
  const t = getDictionary(lang);
  const date = post.published_at ?? post.created_at;
  return (
    <article className="mx-auto max-w-4xl px-4 pt-6 sm:px-6 sm:pt-10">
      <Link href={localePath(lang, "/news")} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-indigo hover:text-magenta">
        <ArrowLeft size={20} /> {t.news.back}
      </Link>
      <time dateTime={date} className="stamp mt-6 block w-fit text-magenta">
        {formatDate(date, {}, lang)}
      </time>
      <h1 dir="auto" className="mt-5 text-[clamp(2.5rem,7vw,5rem)] font-extrabold text-indigo">{post.title}</h1>
      {post.body && <Markdown className="mt-8 text-xl leading-relaxed">{post.body}</Markdown>}
    </article>
  );
}
