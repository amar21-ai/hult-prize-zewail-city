import { en, type Dictionary } from "./dictionaries/en";

export type Locale = "en";

export const defaultLocale: Locale = "en";

const dictionaries: Record<Locale, Dictionary> = { en };

// Arabic goes here in Phase 4: add `ar` with `dir: "rtl"`.
export const localeDirection: Record<Locale, "ltr" | "rtl"> = { en: "ltr" };

export function getDictionary(locale: Locale = defaultLocale): Dictionary {
  return dictionaries[locale];
}

export type { Dictionary };
