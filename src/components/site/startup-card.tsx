import Image from "next/image";
import Link from "next/link";
import { localePath, type Locale } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import type { Startup } from "@/lib/types";

const TONES = ["bg-pink", "bg-lavender", "bg-white", "bg-indigo"];

/** Startup as a sticker: logo (or a bold monogram), name, tagline. */
export function StartupCard({
  startup,
  index = 0,
  headingLevel = "h2",
  lang = "en",
}: {
  startup: Startup;
  index?: number;
  headingLevel?: "h2" | "h3";
  lang?: Locale;
}) {
  const Heading = headingLevel;
  const logo = mediaUrl(startup.logo_path);
  const photo = startup.images[0];
  const tone = TONES[index % TONES.length];
  const dark = tone === "bg-indigo";

  return (
    <Link
      href={localePath(lang, `/startups/${startup.slug}`)}
      className="group block transition-transform duration-150 hover:-translate-y-1"
      style={{ transform: `rotate(${[0, -1, 0.8, 0][index % 4]}deg)` }}
    >
      <article className={`sticker h-full overflow-hidden ${dark ? "bg-indigo text-white" : "bg-white"}`}>
        {photo && index % 3 === 0 ? (
          <div className="relative aspect-[16/10] border-b-[3px] border-ink">
            <Image src={mediaUrl(photo.path)!} alt={photo.alt} fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover" />
          </div>
        ) : null}
        <div className="flex items-start gap-4 p-5">
          <div className={`relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl border-[3px] border-ink ${logo ? "bg-white" : tone === "bg-white" ? "bg-pink" : dark ? "bg-magenta" : tone}`}>
            {logo ? (
              <Image src={logo} alt={`${startup.name} logo`} fill sizes="64px" className="object-contain p-1.5" />
            ) : (
              <span aria-hidden="true" className="font-display text-3xl font-extrabold text-indigo">
                {startup.name.charAt(0)}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <Heading dir="auto" className={`text-2xl font-extrabold ${dark ? "text-white" : "text-indigo group-hover:text-magenta"}`}>{startup.name}</Heading>
            {startup.tagline && <p dir="auto" className={`mt-1 ${dark ? "text-white/90" : "text-ink/80"}`}>{startup.tagline}</p>}
          </div>
        </div>
      </article>
    </Link>
  );
}
