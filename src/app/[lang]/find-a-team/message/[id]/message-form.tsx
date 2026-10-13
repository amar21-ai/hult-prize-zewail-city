"use client";

import { useActionState, useState } from "react";
import { keepValues } from "@/lib/forms";
import type { Dictionary, Locale } from "@/lib/i18n";
import { messageSeeker, type MessageState } from "../../actions";

const field =
  "block w-full min-h-12 rounded-xl border-[3px] border-ink bg-white px-4 py-2.5 text-base text-ink aria-[invalid=true]:border-magenta";

export function MessageForm({ lang, seekerId, seekerName, t }: { lang: Locale; seekerId: string; seekerName: string; t: Dictionary["findTeam"]["message"] }) {
  const [state, action, pending] = useActionState<MessageState, FormData>(messageSeeker.bind(null, seekerId), {});
  const [startedAt] = useState(() => Date.now());
  const err = state.fieldErrors ?? {};

  if (state.ok) {
    return (
      <p role="status" className="sticker bg-pink p-6 font-display text-2xl font-extrabold">
        {t.sent}
      </p>
    );
  }

  return (
    <form onSubmit={keepValues(action)} noValidate className="space-y-5">
      <input type="hidden" name="started_at" value={startedAt} />
      <input type="hidden" name="lang" value={lang} />
      <div aria-hidden="true" className="absolute -start-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="m-website">Leave empty</label>
        <input id="m-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      {/* Each field shares three rows with its neighbour (label+help, input, error) so the inputs line up. */}
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-y-0">
        <div className="sm:row-span-3 sm:grid sm:grid-rows-subgrid">
          <label htmlFor="m-name" className="mb-1.5 block font-bold">
            {t.name}
          </label>
          <input id="m-name" name="name" autoComplete="name" aria-invalid={Boolean(err.name)} className={field} />
          <div>{err.name && <p className="mt-1 text-sm font-bold text-magenta">{err.name}</p>}</div>
        </div>
        <div className="sm:row-span-3 sm:grid sm:grid-rows-subgrid">
          <div>
            <label htmlFor="m-email" className="mb-1.5 block font-bold">
              {t.email}
            </label>
            <p id="m-email-help" className="mb-1.5 text-sm text-ink/75">
              {t.emailHelp.replace("{name}", seekerName)}
            </p>
          </div>
          <input id="m-email" name="email" type="email" autoComplete="email" aria-describedby="m-email-help" aria-invalid={Boolean(err.email)} className={field} />
          <div>{err.email && <p className="mt-1 text-sm font-bold text-magenta">{err.email}</p>}</div>
        </div>
      </div>
      <div>
        <label htmlFor="m-message" className="mb-1.5 block font-bold">
          {t.message}
        </label>
        <textarea id="m-message" name="message" rows={6} aria-invalid={Boolean(err.message)} className={field} />
        {err.message && <p className="mt-1 text-sm font-bold text-magenta">{err.message}</p>}
      </div>
      <div role="status" aria-live="polite">
        {state.error && <p className="font-bold text-magenta">{state.error}</p>}
      </div>
      <button type="submit" className="btn bg-magenta text-white" disabled={pending}>
        {t.send}
      </button>
    </form>
  );
}
