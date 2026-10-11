import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Link as LinkIcon } from "@/components/icons";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import type { Startup } from "@/lib/types";
import { Markdown } from "./markdown";
import { Photo } from "./photo";


const split = (s: string | null) =>
  (s ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

export function StartupDetail({ startup, seasonName, lang = "en" }: { startup: Startup; seasonName?: string | null; lang?: Locale }) {
  const t = getDictionary(lang);
  const logo = mediaUrl(startup.logo_path);
  const members = split(startup.member_names);
  const schools = split(startup.schools);
  const [hero, ...rest] = startup.images;

  return (
    <article className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-10">
      <Link href={localePath(lang, "/startups")} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-indigo hover:text-magenta">
        <ArrowLeft size={20} /> {t.startups.back}
      </Link>

      <header className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end">
        <div className="relative grid size-28 shrink-0 place-items-center overflow-hidden rounded-3xl border-[3px] border-ink bg-white shadow-[var(--shadow-hard-magenta)] sm:size-36">
          {logo ? (
            <Image src={logo} alt={`${startup.name} logo`} fill sizes="144px" className="object-contain p-3" priority />
          ) : (
            <span aria-hidden="true" className="font-display text-6xl font-extrabold text-magenta">
              {startup.name.charAt(0)}
            </span>
          )}
        </div>
        <div>
          {seasonName && <span className="stamp text-magenta">{`${t.season.label} ${seasonName}`}</span>}
          <h1 dir="auto" className="mt-3 text-[clamp(2.75rem,9vw,6.5rem)] font-extrabold text-indigo">{startup.name}</h1>
          {startup.tagline && <p className="mt-2 max-w-2xl text-xl sm:text-2xl">{startup.tagline}</p>}
        </div>
      </header>

      {hero && (
        <Photo path={hero.path} alt={hero.alt} priority sizes="(min-width: 1280px) 1232px, 100vw" className="sticker mt-10 aspect-[4/3] sm:aspect-[21/9]" />
      )}

      <div className="mt-12 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-10">
          {(startup.problem || startup.solution) && (
            <div className="grid gap-5 md:grid-cols-2">
              {startup.problem && (
                <section className="sticker -rotate-1 bg-lavender p-6">
                  <h2 className="text-2xl font-extrabold text-indigo">{t.startups.problem}</h2>
                  <p className="mt-3 text-lg whitespace-pre-line">{startup.problem}</p>
                </section>
              )}
              {startup.solution && (
                <section className="sticker rotate-1 bg-indigo p-6 text-white md:mt-8">
                  <h2 className="text-2xl font-extrabold text-pink">{t.startups.solution}</h2>
                  <p className="mt-3 text-lg whitespace-pre-line">{startup.solution}</p>
                </section>
              )}
            </div>
          )}
          {startup.description && (
            <section>
              <h2 className="text-3xl font-extrabold text-indigo">{t.startups.more}</h2>
              <Markdown className="mt-4 max-w-prose text-lg leading-relaxed">{startup.description}</Markdown>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <dl className="space-y-5">
            {startup.stage && (
              <div>
                <dt className="text-xs font-extrabold tracking-[0.12em] text-magenta uppercase">{t.startups.stage}</dt>
                <dd className="mt-1 font-display text-2xl font-extrabold text-indigo">{startup.stage}</dd>
              </div>
            )}
            {schools.length > 0 && (
              <div>
                <dt className="text-xs font-extrabold tracking-[0.12em] text-magenta uppercase">{t.startups.schools}</dt>
                <dd className="mt-2 flex flex-wrap gap-2">
                  {schools.map((s) => (
                    <span key={s} className="rounded-full border-2 border-ink px-3 py-1 font-semibold">
                      {s}
                    </span>
                  ))}
                </dd>
              </div>
            )}
            {members.length > 0 && (
              <div>
                <dt className="text-xs font-extrabold tracking-[0.12em] text-magenta uppercase">{t.startups.team}</dt>
                <dd>
                  <ul className="mt-2 space-y-1 text-lg font-semibold">
                    {members.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            )}
            {startup.links.length > 0 && (
              <div>
                <dt className="text-xs font-extrabold tracking-[0.12em] text-magenta uppercase">{t.startups.links}</dt>
                <dd>
                  <ul className="mt-2 space-y-1">
                    {startup.links.map((l) => (
                      <li key={l.url}>
                        <a href={l.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex min-h-11 items-center gap-1.5 font-bold text-indigo underline underline-offset-4 hover:text-magenta">
                          <LinkIcon size={18} /> {l.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            )}
          </dl>
        </aside>
      </div>

      {rest.length > 0 && (
        <section className="mt-16">
          <h2 className="text-3xl font-extrabold text-indigo">{t.startups.photos}</h2>
          <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
            {rest.map((img, i) => (
              <li key={img.id} className={i === 0 ? "col-span-2 row-span-2" : ""}>
                <figure>
                  <Photo path={img.path} alt={img.alt} sizes="(min-width: 768px) 33vw, 50vw" className={`rounded-xl border-[3px] border-ink ${i === 0 ? "aspect-square" : "aspect-[4/3]"}`} />
                  {img.caption && <figcaption className="mt-1 text-sm text-ink/75">{img.caption}</figcaption>}
                </figure>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
