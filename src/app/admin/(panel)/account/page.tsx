import { requireStaff } from "@/lib/auth";
import { AccountForm } from "./account-form";

export const metadata = { title: "Your account" };

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  const profile = await requireStaff();
  const { welcome } = await searchParams;

  return (
    <div className="max-w-xl">
      <h1 className="text-4xl font-extrabold text-indigo">Your account</h1>
      {welcome && (
        <p className="mt-3 rounded-lg border-2 border-indigo bg-white p-3 font-semibold">
          Welcome! Set a password so you can sign in with it next time.
        </p>
      )}
      <div className="mt-6 rounded-2xl border-2 border-ink bg-white p-6">
        <AccountForm displayName={profile.display_name ?? ""} email={profile.email ?? ""} />
      </div>
    </div>
  );
}
