import { requireStaff } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n";

const t = getDictionary();

export const metadata = { title: t.admin.dashboard };

// Full dashboard (counts, drafts, recent edits, quick-add) arrives in Phase 1.
export default async function DashboardPage() {
  const profile = await requireStaff();
  return (
    <h1 className="text-4xl font-extrabold text-indigo">
      {t.admin.welcome}, {profile.display_name ?? profile.email}
    </h1>
  );
}
