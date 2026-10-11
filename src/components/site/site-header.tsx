import Link from "next/link";
import { getDictionary } from "@/lib/i18n";
import { MobileMenu } from "./mobile-menu";

const t = getDictionary();

// Phase 1 links; later phases add startups, competition, sponsors, news, FAQ.
export const primaryNav = [
  { href: "/events", label: t.nav.events },
  { href: "/academy", label: t.nav.academy },
  { href: "/team", label: t.nav.team },
  { href: "/people", label: t.nav.people },
  { href: "/about", label: t.nav.about },
  { href: "/seasons", label: t.nav.archive },
];

export function SiteHeader() {
  return (
    <header className="relative z-20 border-b-[3px] border-ink bg-white">
      <a
        href="#main"
        className="absolute start-4 top-2 inline-flex min-h-11 -translate-y-20 items-center rounded-md bg-ink px-3 font-semibold text-white focus:translate-y-0"
      >
        {t.site.skipToContent}
      </a>
      <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3 sm:px-6">
        <Link href="/" className="group flex min-h-11 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid size-10 place-items-center rounded-full border-[3px] border-ink bg-magenta font-display text-lg font-extrabold text-white shadow-[3px_3px_0_0_var(--ink)] transition-transform group-hover:-rotate-6"
          >
            H
          </span>
          <span className="font-display text-lg leading-none font-extrabold text-indigo">
            Hult Prize
            <span className="block text-sm font-bold text-magenta">at Zewail City</span>
          </span>
        </Link>
        <nav aria-label="Main" className="ms-auto hidden lg:block">
          <ul className="flex items-center gap-1">
            {primaryNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-flex min-h-11 items-center rounded-full px-3.5 font-semibold transition-colors hover:bg-lavender"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ms-auto lg:hidden">
          <MobileMenu items={primaryNav} labels={{ menu: t.nav.menu, close: t.nav.close }} />
        </div>
      </div>
    </header>
  );
}
