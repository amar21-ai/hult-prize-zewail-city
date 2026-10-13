import type { Locale } from "./index";

/**
 * Admin-written text has optional Arabic columns (title_ar, body_ar…). On the
 * Arabic site, each filled-in one replaces its English twin; empty ones keep
 * the English text, so nothing goes blank before it's translated.
 */
export function inLang<T extends object>(lang: Locale, row: T): T {
  if (lang !== "ar") return row;
  const out: Record<string, unknown> = { ...(row as Record<string, unknown>) };
  for (const [key, value] of Object.entries(row)) {
    if (key.endsWith("_ar") && typeof value === "string" && value.trim()) out[key.slice(0, -3)] = value;
  }
  return out as T;
}

export const allInLang = <T extends object>(lang: Locale, rows: T[]): T[] => rows.map((r) => inLang(lang, r));
