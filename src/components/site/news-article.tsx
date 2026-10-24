import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "@/components/icons";
import { formatDate } from "@/lib/format";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import type { Announcement } from "@/lib/types";
import { Markdown } from "./markdown";

/** The post's button (e.g. "Register now" → a Google Form). Opens in a new tab. */
export function NewsCta({ post, lang = "en", className = "" }: { post: Announcement; lang?: Locale; className?: string }) {
  if (!post.cta_url) return null;
  const t = getDictionary(lang).news;
  // An English label never shows on the Arabic site: its own label, or the Arabic default.
  const label = (lang === "ar" ? post.cta_label_ar : post.cta_label) || t.ctaDefault;
  return (
    <a href={post.cta_url} target="_blank" rel="noopener noreferrer" className={`btn bg-magenta text-lg text-white ${className}`}>
      <span dir="auto">{label}</span>
      <ArrowRight size={20} />
      <span className="sr-only">{t.opensNewTab}</span>
    </a>
  );
}

/**
 * Cover image shown whole at its own shape (posters carry text, so never cropped).
 * The width/height only reserve space; CSS keeps the real proportions.
 */
export function NewsCover({ post, sizes, priority = false, className = "" }: { post: Announcement; sizes: string; priority?: boolean; className?: string }) {
  const src = mediaUrl(post.cover_path);
  if (!src) return null;
  return (
    <Image src={src} alt={post.cover_alt ?? ""} width={1200} height={1200} sizes={sizes} priority={priority} className={`h-auto w-full ${className}`} />
  );
}

/**
 * Cover in a fixed 4:5 frame, so cards in a row line up whatever the poster's shape.
 * The poster is still shown whole; a blurred copy of it fills any space around it.
 */
export function NewsCoverFrame({ post, sizes, className = "" }: { post: Announcement; sizes: string; className?: string }) {
  const src = mediaUrl(post.cover_path);
  if (!src) return null;
  return (
    <div className={`relative aspect-[4/5] overflow-hidden bg-indigo ${className}`}>
      <Image src={src} alt="" aria-hidden fill sizes={sizes} className="scale-125 object-cover opacity-80 blur-2xl" />
      <Image src={src} alt={post.cover_alt ?? ""} fill sizes={sizes} className="object-contain" />
    </div>
  );
}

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
      {post.cover_path && (
        <div className="sticker mx-auto mt-8 max-w-2xl overflow-hidden">
          <NewsCover post={post} sizes="(min-width: 768px) 672px, 100vw" priority />
        </div>
      )}
      <NewsCta post={post} lang={lang} className="mt-8" />
      {post.body && <Markdown className="mt-8 text-xl leading-relaxed">{post.body}</Markdown>}
      {post.cta_url && post.body && post.body.length > 600 && <NewsCta post={post} lang={lang} className="mt-8" />}
    </article>
  );
}
