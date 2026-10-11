import { ButtonLink } from "@/components/ui/button";
import { Stamp } from "@/components/ui/stamp";
import { getDictionary } from "@/lib/i18n";

const t = getDictionary();

export default function NotFound() {
  return (
    <main id="main" className="mx-auto grid min-h-dvh max-w-7xl content-center px-4 py-16 sm:px-6">
      <Stamp tone="magenta">404</Stamp>
      <h1 className="mt-6 text-[clamp(3.5rem,14vw,10rem)] font-extrabold text-indigo">{t.notFound.title}</h1>
      <p className="mt-4 text-xl">{t.notFound.body}</p>
      <div className="mt-8">
        <ButtonLink href="/">{t.notFound.home}</ButtonLink>
      </div>
    </main>
  );
}
