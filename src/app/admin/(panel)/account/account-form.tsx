"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { updateAccount, type AccountState } from "./actions";

const field = "block w-full min-h-11 rounded-lg border-2 border-ink bg-white px-3 py-2 text-base";

export function AccountForm({ displayName, email }: { displayName: string; email: string }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(updateAccount, {});

  return (
    <form action={action} className="space-y-5">
      <p className="text-sm text-ink/70">
        Signed in as <strong className="text-ink">{email}</strong>
      </p>
      <div>
        <label htmlFor="display_name" className="mb-1.5 block font-semibold">
          Your name
        </label>
        <p className="mb-2 text-sm text-ink/70">Shown in the audit log next to your changes.</p>
        <input id="display_name" name="display_name" defaultValue={displayName} required className={field} />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block font-semibold">
          New password
        </label>
        <p className="mb-2 text-sm text-ink/70">Leave empty to keep your current password. At least 10 characters.</p>
        <input id="password" name="password" type="password" autoComplete="new-password" className={field} />
      </div>
      <div role="status" aria-live="polite" className="min-h-6 text-sm font-semibold">
        {state.error && <p className="text-magenta">{state.error}</p>}
        {state.message && <p className="text-indigo">{state.message}</p>}
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
