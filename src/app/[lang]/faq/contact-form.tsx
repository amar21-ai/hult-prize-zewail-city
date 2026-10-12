"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { keepValues } from "@/lib/forms";
import { localePath, type Dictionary, type Locale } from "@/lib/i18n";
import { sendContactMessage, type ContactState } from "./actions";

const field =
  "block w-full min-h-12 rounded-xl border-[3px] border-ink bg-white px-4 py-2.5 text-base text-ink placeholder:text-ink/50 aria-[invalid=true]:border-magenta";

export function ContactForm({ lang, t }: { lang: Locale; t: Dictionary["contact"] }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContactMessage, {});
  const [startedAt] = useState(() => Date.now());
  const err = state.fieldErrors ?? {};

  if (state.ok) {
    return (
      <p role="status" className="sticker bg-pink p-6 font-display text-2xl font-extrabold text-ink">
        {t.sent}
      </p>
    );
  }

  const input = (name: "name" | "email" | "subject", label: string, type = "text", required = true, autoComplete?: string) => (
    <div>
      <label htmlFor={`c-${name}`} className="mb-1.5 block font-bold">
        {label}
        {!required && (
          <>
            {" "}
            <span className="ms-1 text-sm font-normal text-ink/70">({t.optional})</span>
          </>
        )}
      </label>
      <input
        id={`c-${name}`}
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        aria-invalid={Boolean(err[name])}
        aria-describedby={err[name] ? `c-${name}-err` : undefined}
        className={field}
      />
      {err[name] && (
        <p id={`c-${name}-err`} className="mt-1 text-sm font-bold text-magenta">
          {err[name]}
        </p>
      )}
    </div>
  );

  return (
    <form onSubmit={keepValues(action)} className="space-y-5" noValidate>
      <input type="hidden" name="started_at" value={startedAt} />
      <input type="hidden" name="lang" value={lang} />
      {/* Honeypot: hidden from people and assistive tech, tempting to bots. */}
      <div aria-hidden="true" className="absolute -start-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="c-website">{t.honeypot}</label>
        <input id="c-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        {input("name", t.name, "text", true, "name")}
        {input("email", t.email, "email", true, "email")}
      </div>
      {input("subject", t.subject, "text", false)}
      <div>
        <label htmlFor="c-message" className="mb-1.5 block font-bold">
          {t.message}
        </label>
        <textarea
          id="c-message"
          name="message"
          rows={6}
          required
          aria-invalid={Boolean(err.message)}
          aria-describedby={err.message ? "c-message-err" : undefined}
          className={field}
        />
        {err.message && (
          <p id="c-message-err" className="mt-1 text-sm font-bold text-magenta">
            {err.message}
          </p>
        )}
      </div>
      <p className="text-sm text-ink/75">
        {t.privacy}{" "}
        <Link href={localePath(lang, "/privacy")} className="font-semibold text-indigo underline underline-offset-2">
          {t.privacyLink}
        </Link>
      </p>
      <div role="status" aria-live="polite">
        {state.error && <p className="font-bold text-magenta">{state.error}</p>}
      </div>
      <button type="submit" className="btn bg-magenta text-white" disabled={pending}>
        {pending ? t.sending : t.send}
      </button>
    </form>
  );
}
