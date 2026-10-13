"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { keepValues } from "@/lib/forms";
import { localePath, type Dictionary, type Locale } from "@/lib/i18n";
import { joinBoard, type JoinState } from "../actions";

const field =
  "block w-full min-h-12 rounded-xl border-[3px] border-ink bg-white px-4 py-2.5 text-base text-ink placeholder:text-ink/50 aria-[invalid=true]:border-magenta";

type T = Dictionary["findTeam"];

function Field({
  id,
  label,
  help,
  error,
  paired = false,
  children,
}: {
  id: string;
  label: string;
  help?: string;
  error?: string;
  /** Side by side with another field: share rows (label+help, input, error) so the inputs line up. */
  paired?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={paired ? "sm:row-span-3 sm:grid sm:grid-rows-subgrid" : ""}>
      <div>
        <label htmlFor={id} className="mb-1 block text-lg font-bold">
          {label}
        </label>
        {help && (
          <p id={`${id}-help`} className="mb-2 text-sm text-ink/75">
            {help}
          </p>
        )}
      </div>
      {children}
      <div>
        {error && (
          <p id={`${id}-err`} className="mt-1 text-sm font-bold text-magenta">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

const describe = (id: string, help?: string, error?: string) => [help && `${id}-help`, error && `${id}-err`].filter(Boolean).join(" ") || undefined;

export function JoinForm({ lang, t, boardOpen }: { lang: Locale; t: T; boardOpen: boolean }) {
  const [state, action, pending] = useActionState<JoinState, FormData>(joinBoard, {});
  const [startedAt] = useState(() => Date.now());
  const [registerOnly, setRegisterOnly] = useState(!boardOpen);
  const [contact, setContact] = useState<"relay" | "linkedin" | "instagram">("relay");
  const err = state.fieldErrors ?? {};
  const j = t.join;

  if (state.ok) {
    return (
      <div role="status" className="sticker space-y-4 bg-pink p-6 sm:p-8">
        <p className="font-display text-3xl font-extrabold text-ink">{state.registeredOnly ? j.registeredTitle : j.sentTitle}</p>
        {state.registeredOnly ? (
          <p className="text-lg">{j.registeredBody}</p>
        ) : (
          <>
            <p className="text-lg">
              {j.sentBody} {state.emailed && j.sentEmailed}
            </p>
            {state.manageUrl && (
              <Link href={localePath(lang, state.manageUrl)} className="block break-all rounded-xl border-[3px] border-ink bg-white p-3 font-bold underline underline-offset-4">
                {typeof window !== "undefined" ? `${window.location.origin}${localePath(lang, state.manageUrl)}` : state.manageUrl}
              </Link>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={keepValues(action)} noValidate className="space-y-7">
      <input type="hidden" name="started_at" value={startedAt} />
      <input type="hidden" name="lang" value={lang} />
      <div aria-hidden="true" className="absolute -start-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="j-website">Leave empty</label>
        <input id="j-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {!registerOnly && (
        <fieldset>
          <legend className="mb-2 text-lg font-bold">{j.kind}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["looking_for_team", "looking_for_members"] as const).map((k) => (
              <label
                key={k}
                className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-[3px] border-ink bg-white px-4 font-bold has-[:checked]:bg-indigo has-[:checked]:text-white has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-magenta"
              >
                <input type="radio" name="kind" value={k} className="size-5 accent-magenta" />
                {t.kinds[k]}
              </label>
            ))}
          </div>
          {err.kind && <p className="mt-1 text-sm font-bold text-magenta">{err.kind}</p>}
        </fieldset>
      )}

      <div className="grid gap-6 sm:grid-cols-2 sm:gap-y-0">
        <Field paired id="j-name" label={j.name} help={j.nameHelp} error={err.name}>
          <input id="j-name" name="name" autoComplete="given-name" aria-invalid={Boolean(err.name)} aria-describedby={describe("j-name", j.nameHelp, err.name)} className={field} />
        </Field>
        <Field paired id="j-email" label={j.email} help={j.emailHelp} error={err.email}>
          <input id="j-email" name="email" type="email" autoComplete="email" aria-invalid={Boolean(err.email)} aria-describedby={describe("j-email", j.emailHelp, err.email)} className={field} />
        </Field>
      </div>
      <Field id="j-school" label={j.school} help={j.schoolHelp} error={err.school}>
        <input id="j-school" name="school" aria-describedby={describe("j-school", j.schoolHelp, err.school)} className={field} />
      </Field>

      {!registerOnly && (
        <>
          <Field id="j-interests" label={j.interests} help={j.interestsHelp} error={err.interests}>
            <input id="j-interests" name="interests" aria-describedby={describe("j-interests", j.interestsHelp, err.interests)} className={field} />
          </Field>
          <Field id="j-looking" label={j.lookingFor} help={j.lookingForHelp} error={err.looking_for}>
            <textarea id="j-looking" name="looking_for" rows={3} aria-invalid={Boolean(err.looking_for)} aria-describedby={describe("j-looking", j.lookingForHelp, err.looking_for)} className={field} />
          </Field>
          <Field id="j-about" label={j.about} help={j.aboutHelp} error={err.about}>
            <textarea id="j-about" name="about" rows={3} aria-describedby={describe("j-about", j.aboutHelp, err.about)} className={field} />
          </Field>

          <fieldset>
            <legend className="mb-2 text-lg font-bold">{j.contact}</legend>
            <div className="space-y-2">
              {(
                [
                  ["relay", j.contactRelay, j.contactRelayHelp],
                  ["linkedin", j.contactLinkedin, null],
                  ["instagram", j.contactInstagram, null],
                ] as const
              ).map(([value, label, help]) => (
                <label key={value} className="flex min-h-11 cursor-pointer items-start gap-3">
                  <input
                    type="radio"
                    name="contact_method"
                    value={value}
                    checked={contact === value}
                    onChange={() => setContact(value)}
                    className="mt-1 size-5 accent-magenta"
                  />
                  <span>
                    <span className="font-bold">{label}</span>
                    {help && <span className="block text-sm text-ink/75">{help}</span>}
                  </span>
                </label>
              ))}
            </div>
            {contact !== "relay" && (
              <div className="mt-3">
                <Field id="j-contact" label={j.contactValue} help={j.contactValueHelp} error={err.contact_value}>
                  <input
                    id="j-contact"
                    name="contact_value"
                    placeholder={contact === "linkedin" ? "https://www.linkedin.com/in/…" : "@your.handle"}
                    aria-invalid={Boolean(err.contact_value)}
                    aria-describedby={describe("j-contact", j.contactValueHelp, err.contact_value)}
                    className={field}
                  />
                </Field>
              </div>
            )}
          </fieldset>
        </>
      )}

      {boardOpen && (
        <label className="flex min-h-11 cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            name="register_only"
            checked={registerOnly}
            onChange={(e) => setRegisterOnly(e.target.checked)}
            className="mt-1 size-5 accent-magenta"
          />
          <span className="font-semibold">{j.registerOnly}</span>
        </label>
      )}
      {!boardOpen && <input type="hidden" name="register_only" value="on" />}

      <div className="rounded-xl border-[3px] border-ink bg-white p-4">
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" name="consent" required aria-invalid={Boolean(err.consent)} className="mt-1 size-5 shrink-0 accent-magenta" />
          <span>{j.consent}</span>
        </label>
        <Link href={localePath(lang, "/privacy")} target="_blank" className="mt-2 ms-8 inline-flex min-h-11 items-center text-sm font-semibold text-indigo underline underline-offset-2">
          {j.privacyLink}
        </Link>
        {err.consent && <p className="mt-2 text-sm font-bold text-magenta">{err.consent}</p>}
      </div>

      <div role="status" aria-live="polite">
        {state.error && <p className="font-bold text-magenta">{state.error}</p>}
      </div>
      <button type="submit" className="btn bg-magenta text-lg text-white" disabled={pending}>
        {pending ? j.sending : j.submit}
      </button>
    </form>
  );
}
