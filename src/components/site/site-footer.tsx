import Image from "next/image";
import Link from "next/link";
import { getSiteSettings } from "@/lib/data/public";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import { SOCIAL_LABELS, type SocialNetwork } from "@/lib/social";
import { getNavigation } from "./site-header";

export async function SiteFooter({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);
  const [settings, nav] = await Promise.all([getSiteSettings(), getNavigation(lang)]);
  const socials = settings?.social_links ?? [];

  return (
    <footer className="mt-24 border-t-[3px] border-ink bg-indigo text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-display text-4xl leading-none font-extrabold sm:text-6xl">
            {t.site.brandTop}
            <span className="block text-pink">{t.site.brandBottom}</span>
          </p>
          {/* Official EF Hult Prize logo (white), from hultprize.org. */}
          <div className="mt-6 flex flex-col gap-2">
            <span className="text-sm text-white/80">{t.footer.partOf}</span>
            <Image src="/hult/ef-hult-prize-logo-white.svg" alt={t.footer.logoAlt} width={220} height={51} unoptimized className="h-auto w-[220px]" />
          </div>
          {settings?.footer_text && (
            <p dir="auto" className="mt-4 max-w-prose text-white/85">
              {settings.footer_text}
            </p>
          )}
        </div>
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-6">
            {[...nav.primary, nav.cta, ...nav.secondary].map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="inline-flex min-h-11 items-center font-semibold hover:text-pink hover:underline">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-col items-start gap-3 md:items-end">
          {settings?.contact_email && (
            <a href={`mailto:${settings.contact_email}`} className="inline-flex min-h-11 items-center text-lg font-bold underline underline-offset-4 hover:text-pink">
              {settings.contact_email}
            </a>
          )}
          {socials.length > 0 && (
            <ul className="flex flex-wrap gap-2 md:justify-end">
              {socials.map((s) => (
                <li key={s.network}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center rounded-full border-2 border-white px-4 font-bold hover:bg-white hover:text-indigo"
                  >
                    {SOCIAL_LABELS[s.network as SocialNetwork] ?? s.network}
                  </a>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-sm text-white/80">
            © {new Date().getFullYear()} {t.footer.rights}
          </p>
          <div className="flex gap-5">
            <Link href={localePath(lang, "/privacy")} className="inline-flex min-h-11 items-center text-sm text-white/80 underline underline-offset-4">
              {t.footer.privacy}
            </Link>
            <Link href="/admin" className="inline-flex min-h-11 items-center text-sm text-white/80 underline underline-offset-4">
              {t.footer.admin}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
