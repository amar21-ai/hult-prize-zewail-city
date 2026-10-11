"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { localePath, stripLocale, type Locale } from "@/lib/i18n";

/** Links to the same page in the other language. */
export function LanguageSwitch({ lang, labels }: { lang: Locale; labels: { label: string; aria: string } }) {
  const pathname = usePathname() ?? "/";
  const other: Locale = lang === "ar" ? "en" : "ar";
  return (
    <Link
      href={localePath(other, stripLocale(pathname))}
      hrefLang={other}
      lang={other}
      aria-label={labels.aria}
      className="inline-flex min-h-11 items-center rounded-full px-3 font-bold text-indigo hover:bg-lavender"
    >
      {labels.label}
    </Link>
  );
}
