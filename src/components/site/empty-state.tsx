import { Stamp } from "@/components/ui/stamp";
import { getDictionary, type Locale } from "@/lib/i18n";


/** A designed "nothing yet" block, so early-season pages still look intentional. */
export function EmptyState({ title, body, stamp, lang = "en" }: { title: string; body?: string; stamp?: string; lang?: Locale }) {
  stamp ??= getDictionary(lang).common.soon;
  return (
    <div className="relative mt-4 overflow-hidden rounded-[var(--radius)] border-[3px] border-ink bg-indigo p-8 text-white shadow-[var(--shadow-hard-magenta)] sm:p-12">
      <Stamp tone="white" tilt={-6}>
        {stamp}
      </Stamp>
      <p className="relative z-10 mt-6 max-w-3xl font-display text-[clamp(2rem,6vw,4rem)] leading-none font-extrabold">{title}</p>
      {body && <p className="relative z-10 mt-4 max-w-xl text-lg text-white/85">{body}</p>}
      <svg aria-hidden="true" viewBox="0 0 200 200" className="absolute -end-16 -bottom-16 size-40 text-magenta opacity-60 sm:-end-10 sm:-bottom-10 sm:size-72 sm:opacity-100">
        <circle cx="100" cy="100" r="80" fill="none" stroke="currentColor" strokeWidth="18" strokeDasharray="30 18" />
      </svg>
    </div>
  );
}
