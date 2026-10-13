import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { Markdown } from "@/components/site/markdown";
import { SectionHeading } from "@/components/site/section-heading";
import { getFaqs, getSiteSettings } from "@/lib/data/public";
import { allInLang } from "@/lib/i18n/content";
import { getDictionary, langFrom, localePath, type Locale } from "@/lib/i18n";
import { SOCIAL_LABELS, type SocialNetwork } from "@/lib/social";
import { ContactForm } from "./contact-form";


export const revalidate = 3600;
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const t = getDictionary(await langFrom(params));
  return { title: t.faq.title, description: t.faq.intro };
}

/** Photo, the club's email and socials (when set in Settings), and links to the pages that answer most questions. */
async function HelpPanel({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);
  const settings = await getSiteSettings();
  const socials = settings?.social_links ?? [];
  const hasContact = Boolean(settings?.contact_email) || socials.length > 0;

  return (
    <div className="space-y-8">
      <div className="sticker relative aspect-[16/9] -rotate-1 overflow-hidden">
        <Image src="/hult/stage-1-qualifiers.webp" alt={t.about.stages[0].alt} fill sizes="(min-width: 1024px) 520px, 100vw" className="object-cover" />
      </div>

      {hasContact && (
        <section aria-labelledby="other-ways">
          <h2 id="other-ways" className="text-2xl font-extrabold text-indigo">
            {t.faq.otherWays}
          </h2>
          {settings?.contact_email && (
            <a href={`mailto:${settings.contact_email}`} className="mt-3 inline-flex min-h-11 items-center text-lg font-bold text-magenta underline underline-offset-4">
              {settings.contact_email}
            </a>
          )}
          {socials.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {socials.map((s) => (
                <li key={s.network}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center rounded-full border-2 border-ink px-4 font-bold hover:bg-indigo hover:text-white"
                  >
                    {SOCIAL_LABELS[s.network as SocialNetwork] ?? s.network}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section aria-labelledby="quick-links">
        <h2 id="quick-links" className="text-2xl font-extrabold text-indigo">
          {t.faq.quickLinks}
        </h2>
        <ul className="mt-4 space-y-3">
          {t.faq.links.map((l) => (
            <li key={l.path}>
              <Link href={localePath(lang, l.path)} className="sticker group flex items-center justify-between gap-4 bg-white p-4 transition-transform hover:-translate-y-0.5">
                <span>
                  <span className="block text-lg font-extrabold text-indigo group-hover:underline">{l.title}</span>
                  <span className="block text-ink/80">{l.body}</span>
                </span>
                <ArrowRight className="shrink-0 text-magenta" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default async function FaqPage({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await langFrom(params);
  const t = getDictionary(lang);
  const faqs = allInLang(lang, await getFaqs());

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
      <SectionHeading as="h1">{t.faq.title}</SectionHeading>
      <p className="mt-4 mb-12 max-w-2xl text-xl">{t.faq.intro}</p>

      <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-12">
          {faqs.length > 0 && (
            <section aria-labelledby="questions">
              <h2 id="questions" className="sr-only">
                {t.faq.questions}
              </h2>
              <ul className="space-y-3">
                {faqs.map((f, i) => (
                  <li key={f.id}>
                    <details className="group sticker bg-white open:bg-lavender" open={i === 0}>
                      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 p-5 text-xl font-extrabold text-indigo [&::-webkit-details-marker]:hidden">
                        <span dir="auto">{f.question}</span>
                        <span aria-hidden="true" className="font-display text-3xl text-magenta transition-transform duration-150 group-open:rotate-45">
                          +
                        </span>
                      </summary>
                      <Markdown className="px-5 pb-5 text-lg">{f.answer}</Markdown>
                    </details>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="contact">
            <h2 id="contact" className="text-3xl font-extrabold text-indigo sm:text-4xl">
              {t.contact.title}
            </h2>
            <p className="mt-2 mb-6 text-lg">{t.contact.intro}</p>
            <ContactForm lang={lang} t={t.contact} />
          </section>
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <HelpPanel lang={lang} />
        </aside>
      </div>
    </div>
  );
}
