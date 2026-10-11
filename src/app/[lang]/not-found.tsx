"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Stamp } from "@/components/ui/stamp";
import { getDictionary, localePath } from "@/lib/i18n";

// not-found pages don't receive route params, so the locale comes from the URL.
export default function NotFound() {
  const pathname = usePathname() ?? "/";
  const lang = pathname === "/ar" || pathname.startsWith("/ar/") ? "ar" : "en";
  const t = getDictionary(lang);
  return (
    <div className="mx-auto grid min-h-[60dvh] max-w-7xl content-center px-4 py-16 sm:px-6">
      <Stamp tone="magenta">404</Stamp>
      <h1 className="mt-6 text-[clamp(3.5rem,14vw,10rem)] font-extrabold text-indigo">{t.notFound.title}</h1>
      <p className="mt-4 text-xl">{t.notFound.body}</p>
      <div className="mt-8">
        <Link href={localePath(lang, "/")} className="btn bg-magenta text-white">
          {t.notFound.home}
        </Link>
      </div>
    </div>
  );
}
