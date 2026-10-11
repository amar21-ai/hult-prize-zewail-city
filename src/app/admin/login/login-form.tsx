"use client";

import { startTransition, useActionState } from "react";
import { keepValues } from "@/lib/forms";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/lib/i18n";
import { sendMagicLink, signIn, type LoginState } from "./actions";

const field =
  "block w-full min-h-11 rounded-lg border-2 border-ink bg-white px-3 py-2 text-base text-ink placeholder:text-ink/50";

export function LoginForm({ t, next }: { t: Dictionary["auth"]; next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});
  const [linkState, linkAction, linkPending] = useActionState<LoginState, FormData>(sendMagicLink, {});

  return (
    <form onSubmit={keepValues(action)} className="space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label htmlFor="email" className="mb-1.5 block font-semibold">
          {t.email}
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className={field} />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block font-semibold">
          {t.password}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          className={field}
        />
      </div>

      <div role="status" aria-live="polite" className="min-h-6 text-sm">
        {state.error && <p className="font-semibold text-magenta">{state.error}</p>}
        {linkState.error && <p className="font-semibold text-magenta">{linkState.error}</p>}
        {linkState.message && <p className="font-semibold text-indigo">{linkState.message}</p>}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? t.signingIn : t.signIn}
        </Button>
        <button
          type="button"
          onClick={(e) => {
            const data = new FormData(e.currentTarget.form!);
            startTransition(() => linkAction(data));
          }}
          disabled={linkPending}
          className="min-h-11 font-semibold text-indigo underline decoration-2 underline-offset-4"
        >
          {t.forgot}
        </button>
      </div>
    </form>
  );
}
