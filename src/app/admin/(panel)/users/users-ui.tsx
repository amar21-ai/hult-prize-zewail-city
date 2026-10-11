"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Copy } from "@/components/icons";
import { FieldShell, inputClass, Panel } from "@/components/admin/form-controls";
import { changeRole, inviteUser, newSignInLink, removeUser, type InviteResult } from "./actions";

function LinkBox({ result }: { result: InviteResult }) {
  const [copied, setCopied] = useState(false);
  if (!result.ok) return <p className="text-sm font-semibold text-magenta">{result.error}</p>;
  return (
    <div className="space-y-2 rounded-xl border-2 border-indigo bg-lavender p-3">
      <p className="text-sm font-semibold">{result.message}</p>
      {!result.emailed && (
        <>
          <div className="flex gap-2">
            <input readOnly value={result.link} aria-label="Sign-in link" className={`${inputClass} text-sm`} onFocus={(e) => e.target.select()} />
            <button
              type="button"
              className="btn bg-indigo text-white"
              onClick={async () => {
                await navigator.clipboard.writeText(result.link);
                setCopied(true);
              }}
            >
              <Copy size={18} /> {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="text-xs text-ink/70">The link signs them in once and expires within a day. If it expires, make a new one.</p>
        </>
      )}
    </div>
  );
}

export function InviteForm() {
  const router = useRouter();
  const [v, setV] = useState({ email: "", display_name: "", role: "editor" as "admin" | "editor" });
  const [result, setResult] = useState<InviteResult | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await inviteUser(v);
          setResult(r);
          if (r.ok) {
            setV({ email: "", display_name: "", role: "editor" });
            router.refresh();
          }
        });
      }}
    >
      <Panel title="Invite someone">
        <div className="grid gap-5 sm:grid-cols-2">
          <FieldShell id="i-name" label="Name" required>
            <input id="i-name" required value={v.display_name} onChange={(e) => setV({ ...v, display_name: e.target.value })} className={inputClass} />
          </FieldShell>
          <FieldShell id="i-email" label="Email" required>
            <input id="i-email" type="email" required value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} className={inputClass} />
          </FieldShell>
        </div>
        <fieldset>
          <legend className="mb-2 font-semibold">Role</legend>
          <div className="flex flex-wrap gap-4">
            {(["editor", "admin"] as const).map((r) => (
              <label key={r} className="flex min-h-11 items-center gap-2">
                <input type="radio" name="role" checked={v.role === r} onChange={() => setV({ ...v, role: r })} className="size-5 accent-magenta" />
                <span className="font-semibold">{r === "admin" ? "Admin" : "Editor"}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <button className="btn bg-magenta text-white" disabled={pending}>
          {pending ? "Inviting…" : "Invite"}
        </button>
        {result && <LinkBox result={result} />}
      </Panel>
    </form>
  );
}

export function UserRow({
  user,
  isMe,
  isLastAdmin,
}: {
  user: { id: string; email: string; name: string; role: "admin" | "editor"; detail: string };
  isMe: boolean;
  isLastAdmin: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [link, setLink] = useState<InviteResult | null>(null);

  return (
    <li className="space-y-3 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold">
            {user.name} {isMe && <span className="text-sm font-semibold text-ink/70">(you)</span>}
          </p>
          <p className="text-sm text-ink/70">
            {user.email} · {user.detail}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={`Role for ${user.name}`}
            value={user.role}
            disabled={pending || isLastAdmin}
            title={isLastAdmin ? "The last admin can't be demoted" : undefined}
            onChange={(e) =>
              start(async () => {
                const r = await changeRole(user.id, e.target.value as "admin" | "editor");
                setError(r.ok ? null : r.error ?? null);
                router.refresh();
              })
            }
            className="min-h-11 rounded-lg border-2 border-ink/60 bg-white px-2 font-semibold"
          >
            <option value="editor">Editor</option>
            <option value="admin">Admin</option>
          </select>
          <button
            type="button"
            className="inline-flex min-h-11 items-center rounded-lg px-2.5 text-sm font-semibold hover:bg-lavender"
            disabled={pending}
            onClick={() => start(async () => setLink(await newSignInLink(user.id)))}
          >
            New sign-in link
          </button>
          {!isMe && (
            <button
              type="button"
              className="inline-flex min-h-11 items-center rounded-lg px-2.5 text-sm font-semibold text-magenta hover:bg-lavender"
              disabled={pending}
              onClick={() => {
                if (confirm(`Remove ${user.name}? They won't be able to sign in. Their content stays.`)) {
                  start(async () => {
                    const r = await removeUser(user.id);
                    setError(r.ok ? null : r.error ?? null);
                    router.refresh();
                  });
                }
              }}
            >
              Remove
            </button>
          )}
        </div>
      </div>
      {error && <p className="text-sm font-semibold text-magenta">{error}</p>}
      {link && <LinkBox result={link} />}
    </li>
  );
}
