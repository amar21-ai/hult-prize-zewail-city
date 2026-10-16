import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import Script from "next/script";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { env } from "@/lib/env";
import { arabicFontVars, latinFontVars } from "@/lib/fonts";
import { getDictionary, isLocale, localeDirection, locales, type Locale } from "@/lib/i18n";
import "../globals.css";


export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const t = getDictionary(isLocale(lang) ? lang : "en");
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: t.site.name, template: `%s · ${t.site.shortName}` },
    description: t.site.description,
    openGraph: { siteName: t.site.name, type: "website", locale: lang === "ar" ? "ar_EG" : "en_GB" },
  };
}

export const viewport: Viewport = { themeColor: "#207BB4" };

const UMAMI_ID = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
const UMAMI_SRC = process.env.NEXT_PUBLIC_UMAMI_SRC || "https://cloud.umami.is/script.js";

export default async function PublicRootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;

  return (
    <html lang={locale} dir={localeDirection[locale]}>
      {/* suppressHydrationWarning: extensions like Grammarly add attributes to <body> before React loads. Only affects this element. */}
      <body suppressHydrationWarning className={`${latinFontVars} ${locale === "ar" ? arabicFontVars : ""} antialiased`}>
        <SiteHeader lang={locale} />
        <main id="main">{children}</main>
        <SiteFooter lang={locale} />
        {UMAMI_ID && (
          // Cookieless, privacy-friendly analytics. Honors Do Not Track. Public pages only.
          <Script src={UMAMI_SRC} data-website-id={UMAMI_ID} data-do-not-track="true" strategy="afterInteractive" />
        )}
      </body>
    </html>
  );
}
