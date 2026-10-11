import Link from "next/link";
import { getDictionary } from "@/lib/i18n";

const t = getDictionary();

export function SiteFooter({ footerText }: { footerText?: string | null }) {
  return (
    <footer className="mt-24 border-t-[3px] border-ink bg-indigo text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[2fr_1fr]">
        <div>
          <p className="font-display text-4xl leading-none font-extrabold sm:text-6xl">
            Hult Prize
            <span className="block text-pink">at Zewail City</span>
          </p>
          {footerText && <p className="mt-4 max-w-prose text-white/85">{footerText}</p>}
        </div>
        <div className="flex flex-col items-start gap-2 md:items-end">
          <p className="text-sm text-white/80">
            © {new Date().getFullYear()} {t.footer.rights}
          </p>
          <Link href="/admin" className="inline-flex min-h-11 items-center text-sm text-white/80 underline underline-offset-4">
            {t.footer.admin}
          </Link>
        </div>
      </div>
    </footer>
  );
}
