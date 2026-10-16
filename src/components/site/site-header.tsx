import Image from "next/image";
import Link from "next/link";
import { getSeasons } from "@/lib/data/public";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import { LanguageSwitch } from "./language-switch";
import { MobileMenu } from "./mobile-menu";
import { MoreMenu } from "./more-menu";

export type NavItem = { href: string; label: string };

/** Main + secondary links. Competition appears only once a season's section is public. */
export async function getNavigation(lang: Locale): Promise<{ primary: NavItem[]; secondary: NavItem[]; cta: NavItem }> {
  const t = getDictionary(lang);
  const competitionLive = (await getSeasons()).some((s) => s.competition_published);
  const item = (path: string, label: string) => ({ href: localePath(lang, path), label });
  return {
    primary: [
      item("/events", t.nav.events),
      item("/academy", t.nav.academy),
      item("/startups", t.nav.startups),
      item("/team", t.nav.team),
      item("/news", t.nav.news),
      item("/about", t.nav.about),
    ],
    secondary: [
      ...(competitionLive ? [item("/competition", t.nav.competition)] : []),
      item("/people", t.nav.people),
      item("/sponsors", t.nav.sponsors),
      item("/gallery", t.nav.gallery),
      item("/faq", t.nav.faq),
      item("/seasons", t.nav.archive),
    ],
    cta: item("/find-a-team", t.findTeam.navCta),
  };
}

export async function SiteHeader({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);
  const { primary, secondary, cta } = await getNavigation(lang);
  const switchLabels = { label: t.nav.otherLanguage, aria: t.nav.otherLanguageLabel };

  return (
    <header className="relative z-20 border-b-[3px] border-ink bg-white">
      <a
        href="#main"
        className="absolute start-4 top-2 inline-flex min-h-11 -translate-y-20 items-center rounded-md bg-ink px-3 font-semibold text-white focus:translate-y-0"
      >
        {t.site.skipToContent}
      </a>
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6 xl:gap-6">
        <Link href={localePath(lang, "/")} className="group flex min-h-11 shrink-0 items-center gap-2.5">
          {/* Official EF Hult Prize Zewail City mark; the text next to it is the link's name. */}
          <Image
            src="/brand/ef-hult-prize-zewail-city.png"
            alt=""
            width={44}
            height={44}
            priority
            className="size-11 rounded-xl border-[3px] border-ink shadow-[3px_3px_0_0_var(--ink)] transition-transform group-hover:-rotate-6"
          />
          <span className="font-display text-lg leading-none font-extrabold text-indigo">
            {t.site.brandTop}
            <span className="block text-sm font-bold text-magenta">{t.site.brandBottom}</span>
          </span>
        </Link>
        <nav aria-label="Main" className="ms-auto hidden lg:block">
          <ul className="flex items-center gap-0.5 xl:gap-1">
            {primary.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-flex min-h-11 items-center rounded-full px-2.5 font-semibold whitespace-nowrap transition-colors hover:bg-lavender xl:px-3.5"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <MoreMenu label={t.nav.more} items={secondary} />
            </li>
            <li>
              <LanguageSwitch lang={lang} labels={switchLabels} />
            </li>
            <li className="ms-1">
              <Link href={cta.href} className="btn bg-magenta px-4 whitespace-nowrap text-white">
                {cta.label}
              </Link>
            </li>
          </ul>
        </nav>
        <div className="ms-auto flex items-center gap-1 lg:hidden">
          <LanguageSwitch lang={lang} labels={switchLabels} />
          <MobileMenu cta={cta} primary={primary} secondary={secondary} labels={{ menu: t.nav.menu, close: t.nav.close, more: t.nav.more }} />
        </div>
      </div>
    </header>
  );
}
