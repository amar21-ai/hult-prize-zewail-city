import { ar } from "./dictionaries/ar";
import { en, type Dictionary } from "./dictionaries/en";

export const locales = ["en", "ar"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

const dictionaries: Record<Locale, Dictionary> = { en, ar };

export const localeDirection: Record<Locale, "ltr" | "rtl"> = { en: "ltr", ar: "rtl" };

/** Intl locale per site locale. Arabic keeps Western digits to match the poster numerals. */
export const intlLocale: Record<Locale, string> = { en: "en-GB", ar: "ar-EG-u-nu-latn" };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

export function getDictionary(locale: Locale = defaultLocale): Dictionary {
  return dictionaries[locale];
}

/** English lives at the root ("/events"); other locales are prefixed ("/ar/events"). */
export function localePath(locale: Locale, path: string): string {
  if (locale === defaultLocale) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/** Strip a locale prefix from a pathname: "/ar/events" → "/events". */
export function stripLocale(pathname: string): string {
  for (const l of locales) {
    if (l === defaultLocale) continue;
    if (pathname === `/${l}`) return "/";
    if (pathname.startsWith(`/${l}/`)) return pathname.slice(l.length + 1);
  }
  return pathname;
}

export type { Dictionary };

/** Read the locale from a [lang] route's params (unknown values fall back to English). */
export async function langFrom(params: Promise<{ lang: string }>): Promise<Locale> {
  const { lang } = await params;
  return isLocale(lang) ? lang : defaultLocale;
}
