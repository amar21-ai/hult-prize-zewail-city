import { Stamp } from "@/components/ui/stamp";
import { Squiggle } from "@/components/ui/squiggle";
import { getDictionary } from "@/lib/i18n";

const t = getDictionary();

// Phase 0 skeleton. Phase 1 replaces this with the data-driven home
// (impact numbers, funnel, next event, announcements, startups, sponsors).
export default function HomePage() {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-10 pb-16 sm:px-6 sm:pt-16">
      <Stamp tone="magenta">{t.season.label} 2026/27</Stamp>
      <h1 className="mt-6 max-w-5xl text-[clamp(3rem,11vw,9rem)] font-extrabold text-indigo">
        Hult Prize <Squiggle>at Zewail</Squiggle> City
      </h1>
      <div className="mt-12 grid gap-6 md:grid-cols-[1.4fr_1fr]">
        <div className="sticker -rotate-1 bg-lavender p-6 sm:p-8">
          <h2 className="text-3xl font-extrabold">{t.home.comingTitle}</h2>
          <p className="mt-3 max-w-prose text-lg">{t.home.comingBody}</p>
        </div>
      </div>
    </section>
  );
}
