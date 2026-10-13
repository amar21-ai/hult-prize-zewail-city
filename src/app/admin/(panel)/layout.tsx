import type { Metadata } from "next";
import Link from "next/link";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireStaff } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n";
import { signOut } from "../login/actions";
import { getBadgeCounts } from "./badges";

const t = getDictionary();

export const metadata: Metadata = {
  title: { default: t.admin.title, template: `%s · ${t.admin.title}` },
  robots: { index: false, follow: false },
};

const staffNav = [
  { href: "/admin", label: t.admin.dashboard },
  { href: "/admin/events", label: "Events" },
  { href: "/admin/academy", label: "Academy" },
  { href: "/admin/startups", label: "Startups" },
  { href: "/admin/competition", label: "Competition" },
  { href: "/admin/find-a-team", label: "Find a team" },
  { href: "/admin/team", label: "Team" },
  { href: "/admin/committees", label: "Committees" },
  { href: "/admin/people", label: "Mentors & speakers" },
  { href: "/admin/sponsors", label: "Sponsors" },
  { href: "/admin/news", label: "News" },
  { href: "/admin/faq", label: "FAQ" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/pages", label: "Pages" },
  { href: "/admin/seasons", label: "Seasons" },
  { href: "/admin/trash", label: "Trash" },
  { href: "/admin/audit", label: "Audit log" },
];

const adminNav = [
  { href: "/admin/users", label: "Users" },
  { href: "/admin/settings", label: "Settings" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireStaff();
  const nav = profile.role === "admin" ? [...staffNav, ...adminNav] : staffNav;
  const counts = await getBadgeCounts();

  return (
    <div className="min-h-dvh bg-lavender">
      <header className="border-b-2 border-ink bg-white">
        <div className="mx-auto max-w-6xl space-y-2 px-4 py-3">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/admin" className="font-display text-lg font-extrabold text-indigo">
              {t.site.shortName} <span className="text-magenta">{t.admin.title}</span>
            </Link>
            <div className="ms-auto flex items-center gap-3 text-sm">
              <Link href="/admin/account" className="inline-flex min-h-11 items-center font-semibold">
                <span className="hidden sm:inline">{profile.display_name ?? profile.email}</span>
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
          <AdminNav items={nav} initialCounts={counts} />
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-8 pb-24">
        {children}
      </main>
    </div>
  );
}
