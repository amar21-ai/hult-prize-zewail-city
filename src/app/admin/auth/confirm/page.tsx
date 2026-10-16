import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Stamp } from "@/components/ui/stamp";
import { getDictionary } from "@/lib/i18n";
import { confirmLink } from "./actions";

const t = getDictionary();

export const metadata: Metadata = { title: t.auth.confirmTitle, robots: { index: false } };

/**
 * Landing page for invite and sign-in links. Opening it does nothing on its
 * own: WhatsApp, Gmail and other apps open links in the background to build a
 * preview, and that used to use up the one-time link before the person tapped it.
 */
export default async function ConfirmPage({ searchParams }: { searchParams: Promise<{ token_hash?: string; type?: string }> }) {
  const { token_hash, type } = await searchParams;
  if (!token_hash || !type) redirect("/admin/login?error=link");
  const invite = type === "invite";

  return (
    <main className="grid min-h-dvh place-items-center bg-lavender px-4 py-12">
      <div className="sticker w-full max-w-md p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <Image src="/brand/ef-hult-prize-zewail-city.png" alt="" width={56} height={56} priority className="size-14 rounded-xl border-[3px] border-ink" />
          <Stamp tone="indigo">{t.site.shortName}</Stamp>
        </div>
        <h1 className="mt-5 text-4xl font-extrabold text-indigo">{invite ? t.auth.confirmInviteTitle : t.auth.confirmTitle}</h1>
        <p className="mt-2 mb-6 text-ink/80">{invite ? t.auth.confirmInviteIntro : t.auth.confirmIntro}</p>
        <form action={confirmLink}>
          <input type="hidden" name="token_hash" value={token_hash} />
          <input type="hidden" name="type" value={type} />
          <Button type="submit">{t.auth.confirmButton}</Button>
        </form>
      </div>
    </main>
  );
}
