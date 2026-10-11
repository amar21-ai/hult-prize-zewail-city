import type { Metadata } from "next";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { requireStaff } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n";

const t = getDictionary();

export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

/** Renders drafts with the public design, behind login. */
export default async function PreviewLayout({ children }: { children: React.ReactNode }) {
  await requireStaff();
  return (
    <>
      <div role="status" className="sticky top-0 z-30 border-b-[3px] border-ink bg-pink px-4 py-2 text-center font-bold text-ink">
        {t.preview.banner}
      </div>
      <SiteHeader lang="en" />
      <main id="main">{children}</main>
      <SiteFooter lang="en" />
    </>
  );
}
