import type { Metadata } from "next";
import { Markdown } from "@/components/site/markdown";
import { SectionHeading } from "@/components/site/section-heading";
import { getFaqs } from "@/lib/data/public";
import { getDictionary, langFrom } from "@/lib/i18n";
import { ContactForm } from "./contact-form";


export const revalidate = 3600;
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const t = getDictionary(await langFrom(params));
  return { title: t.faq.title, description: t.faq.intro };
}

export default async function FaqPage({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await langFrom(params);
  const t = getDictionary(lang);
  const faqs = await getFaqs();

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
      <SectionHeading as="h1">{t.faq.title}</SectionHeading>
      <p className="mt-4 mb-12 max-w-2xl text-xl">{t.faq.intro}</p>

      <div className={`grid gap-12 ${faqs.length ? "lg:grid-cols-[1.3fr_1fr]" : ""}`}>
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
                      {f.question}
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

        <section aria-labelledby="contact" className={faqs.length ? "lg:sticky lg:top-6 lg:self-start" : "max-w-2xl"}>
          <h2 id="contact" className="text-3xl font-extrabold text-indigo sm:text-4xl">
            {t.contact.title}
          </h2>
          <p className="mt-2 mb-6 text-lg">{t.contact.intro}</p>
          <ContactForm lang={lang} t={t.contact} />
        </section>
      </div>
    </div>
  );
}
