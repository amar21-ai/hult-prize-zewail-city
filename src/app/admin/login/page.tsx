import type { Metadata } from "next";
import Image from "next/image";
import { Stamp } from "@/components/ui/stamp";
import { getDictionary } from "@/lib/i18n";
import { LoginForm } from "./login-form";

const t = getDictionary();

export const metadata: Metadata = { title: t.auth.loginTitle, robots: { index: false } };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;

  return (
    <main className="grid min-h-dvh place-items-center bg-lavender px-4 py-12">
      <div className="sticker w-full max-w-md p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <Image src="/brand/ef-hult-prize-zewail-city.png" alt="" width={56} height={56} priority className="size-14 rounded-xl border-[3px] border-ink" />
          <Stamp tone="indigo">{t.site.shortName}</Stamp>
        </div>
        <h1 className="mt-5 text-4xl font-extrabold text-indigo">{t.auth.loginTitle}</h1>
        <p className="mt-2 mb-6 text-ink/80">{t.auth.loginIntro}</p>
        {(error === "no-access" || error === "link") && (
          <p role="alert" className="mb-5 rounded-lg border-2 border-magenta bg-white p-3 text-sm font-semibold">
            {error === "link" ? t.auth.linkExpired : t.auth.noAccess}
          </p>
        )}
        <LoginForm t={t.auth} next={next} />
      </div>
    </main>
  );
}
