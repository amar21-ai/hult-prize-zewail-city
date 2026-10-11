import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n";
import { signOut } from "../login/actions";

const t = getDictionary();

export const metadata: Metadata = {
  title: { default: t.admin.title, template: `%s · ${t.admin.title}` },
  robots: { index: false, follow: false },
};

// Phases 1–2 add their sections here.
const nav = [{ href: "/admin", label: t.admin.dashboard }];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireStaff();

  return (
    <div className="min-h-dvh bg-lavender">
      <header className="border-b-2 border-ink bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/admin" className="font-display text-lg font-extrabold text-indigo">
            {t.site.shortName} <span className="text-magenta">{t.admin.title}</span>
          </Link>
          <nav aria-label={t.admin.title} className="flex flex-wrap gap-1">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex min-h-11 items-center rounded-lg px-3 font-semibold hover:bg-lavender"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-3 text-sm">
            <Link href="/admin/account" className="inline-flex min-h-11 items-center font-semibold">
              {profile.display_name ?? profile.email}
              <span className="ms-2 rounded-md bg-lavender px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-indigo">
                {profile.role === "admin" ? t.admin.roleAdmin : t.admin.roleEditor}
              </span>
            </Link>
            <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4">
              {t.admin.viewSite}
            </Link>
            <form action={signOut}>
              <button className="min-h-11 font-semibold text-magenta">{t.auth.signOut}</button>
            </form>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-8">
        {children}
      </main>
    </div>
  );
}
