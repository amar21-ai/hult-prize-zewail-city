import Link from "next/link";
import { getSeasons } from "@/lib/data/public";
import { getDictionary } from "@/lib/i18n";
import { MobileMenu } from "./mobile-menu";
import { MoreMenu } from "./more-menu";

const t = getDictionary();

export type NavItem = { href: string; label: string };

/** Main + secondary links. Competition appears only once a season's section is public. */
export async function getNavigation(): Promise<{ primary: NavItem[]; secondary: NavItem[] }> {
  const competitionLive = (await getSeasons()).some((s) => s.competition_published);
  return {
    primary: [
      { href: "/events", label: t.nav.events },
      { href: "/academy", label: t.nav.academy },
      { href: "/startups", label: t.nav.startups },
      { href: "/team", label: t.nav.team },
      { href: "/news", label: t.nav.news },
      { href: "/about", label: t.nav.about },
    ],
    secondary: [
      ...(competitionLive ? [{ href: "/competition", label: t.nav.competition }] : []),
      { href: "/people", label: t.nav.people },
      { href: "/sponsors", label: t.nav.sponsors },
      { href: "/gallery", label: t.nav.gallery },
      { href: "/faq", label: t.nav.faq },
      { href: "/seasons", label: t.nav.archive },
    ],
  };
}

export async function SiteHeader() {
  const { primary, secondary } = await getNavigation();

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
            {primary.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-flex min-h-11 items-center rounded-full px-3.5 font-semibold transition-colors hover:bg-lavender"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <MoreMenu label={t.nav.more} items={secondary} />
            </li>
            <li className="ms-2">
              <Link href="/find-a-team" className="btn bg-magenta px-4 text-white">
                {t.findTeam.navCta}
              </Link>
            </li>
          </ul>
        </nav>
        <div className="ms-auto lg:hidden">
          <MobileMenu items={[{ href: "/find-a-team", label: t.findTeam.navCta }, ...primary, ...secondary]} labels={{ menu: t.nav.menu, close: t.nav.close }} />
        </div>
      </div>
    </header>
  );
}
