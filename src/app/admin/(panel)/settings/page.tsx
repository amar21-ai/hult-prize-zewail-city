import { Download } from "@/components/icons";
import { PageHeader, Panel } from "@/components/admin/form-controls";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SiteSettings } from "@/lib/types";
import { SettingsForm } from "./settings-form";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("site_settings").select("*").eq("id", 1).maybeSingle();
  const s = (data ?? { social_links: [] }) as Partial<SiteSettings>;

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Settings" intro="Site-wide text and links. Only admins can change these." />
      <SettingsForm
        initial={{
          hero_title: s.hero_title ?? "",
          hero_subtitle: s.hero_subtitle ?? "",
          footer_text: s.footer_text ?? "",
          contact_email: s.contact_email ?? "",
          social: Object.fromEntries((s.social_links ?? []).map((l) => [l.network, l.url])),
        }}
      />
      <Panel title="Backup">
        <p className="-mt-2 text-ink/75">
          Download everything (all seasons, events, people, team, pages, settings and the audit log) as one ZIP with a JSON file and
          a CSV per table. Photos stay in storage; the export lists their paths.
        </p>
        <a href="/admin/export" className="btn bg-indigo text-white" download>
          <Download /> Download backup
        </a>
      </Panel>
    </div>
  );
}
