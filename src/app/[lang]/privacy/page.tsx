import type { Metadata } from "next";
import { Markdown } from "@/components/site/markdown";
import { SectionHeading } from "@/components/site/section-heading";
import { getSiteSettings } from "@/lib/data/public";
import { getDictionary, langFrom, localePath } from "@/lib/i18n";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const t = getDictionary(await langFrom(params));
  return { title: t.privacy.title, description: t.privacy.intro };
}

/** Plain-language privacy notice. Every statement matches what the site actually does. */
export default async function PrivacyPage({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await langFrom(params);
  const t = getDictionary(lang).privacy;
  const settings = await getSiteSettings();
  // Removal requests go to the club email when it's set, otherwise to the contact form.
  const contact = settings?.contact_email
    ? `[${settings.contact_email}](mailto:${settings.contact_email})`
    : `[${t.contactForm}](${localePath(lang, "/faq")})`;

  return (
    <div className="mx-auto max-w-3xl px-4 pt-10 sm:px-6 sm:pt-16">
      <SectionHeading as="h1">{t.title}</SectionHeading>
      <p className="mt-4 text-xl">{t.intro}</p>
      <p className="mt-2 text-sm font-semibold text-ink/70">{t.updated}</p>
      <div className="mt-12 space-y-10">
        {t.sections.map((s) => (
          <section key={s.heading}>
            <h2 className="text-2xl font-extrabold text-indigo sm:text-3xl">{s.heading}</h2>
            <Markdown className="mt-3 text-lg leading-relaxed">{s.body.replace("{contact}", contact)}</Markdown>
          </section>
        ))}
      </div>
    </div>
  );
}
