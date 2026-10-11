"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { FieldShell, inputClass, Panel } from "@/components/admin/form-controls";
import type { ActionResult } from "@/lib/admin/errors";
import { createSeason, makeCurrent, saveSeason, saveSeasonStats } from "./actions";

function useAction() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  const run = (fn: () => Promise<ActionResult>, after?: (r: ActionResult) => void) =>
    start(async () => {
      const r = await fn();
      setResult(r);
      if (r.ok) after?.(r);
    });
  const errors = result && !result.ok ? result.fieldErrors ?? {} : {};
  return { pending, result, run, errors };
}

function ResultLine({ result }: { result: ActionResult | null }) {
  return (
    <p role="status" aria-live="polite" className="min-h-6 text-sm font-semibold">
      {result && (result.ok ? <span className="text-indigo">{result.message}</span> : <span className="text-magenta">{result.error}</span>)}
    </p>
  );
}

export function MakeCurrentButton({ seasonId, name }: { seasonId: string; name: string }) {
  const router = useRouter();
  const { pending, result, run } = useAction();
  return (
    <div>
      <button
        type="button"
        className="btn bg-indigo text-white"
        disabled={pending}
        onClick={() => {
          if (confirm(`Make ${name} the current season? Visitors will see it by default.`)) {
            run(() => makeCurrent(seasonId), () => router.refresh());
          }
        }}
      >
        Make current
      </button>
      {result && !result.ok && <p className="text-sm font-semibold text-magenta">{result.error}</p>}
    </div>
  );
}

const STAT_FIELDS = [
  ["registered_count", "Registered", "Everyone who signed up this season."],
  ["attended_any_session_count", "Attended any session", "People who came to at least one session."],
  ["teams_formed_count", "Teams formed", ""],
  ["finalists_count", "Finalists", "Teams in the campus final."],
  ["regionals_team_count", "Teams to regionals", "Teams that advanced beyond campus."],
  ["schools_count", "Schools represented", "Different schools across the whole season."],
] as const;

export function StatsForm({ seasonId, initial }: { seasonId: string; initial: Record<string, unknown> }) {
  const router = useRouter();
  const [values, setValues] = useState(() =>
    Object.fromEntries(STAT_FIELDS.map(([k]) => [k, initial[k] === null || initial[k] === undefined ? "" : String(initial[k] as number)])),
  );
  const { pending, result, run, errors } = useAction();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveSeasonStats(seasonId, values), () => router.refresh());
      }}
    >
      <Panel title="Impact numbers">
        <p className="-mt-2 text-sm text-ink/70">
          These feed the funnel on the home page. Leave blank to hide a number. Events held and attendee totals are counted from events
          automatically.
        </p>
        <div className="grid gap-5 sm:grid-cols-2">
          {STAT_FIELDS.map(([name, label, help]) => (
            <FieldShell key={name} id={`s-${name}`} label={label} help={help || undefined} error={errors[name]}>
              <input
                id={`s-${name}`}
                inputMode="numeric"
                value={values[name]}
                aria-invalid={Boolean(errors[name])}
                onChange={(e) => setValues((v) => ({ ...v, [name]: e.target.value }))}
                className={`${inputClass} max-w-40`}
              />
            </FieldShell>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button className="btn bg-magenta text-white" disabled={pending}>
            {pending ? "Saving…" : "Save numbers"}
          </button>
          <ResultLine result={result} />
        </div>
      </Panel>
    </form>
  );
}

export function SeasonDetailsForm({
  seasonId,
  initial,
}: {
  seasonId: string;
  initial: { name: string; start_date: string; end_date: string };
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const { pending, result, run, errors } = useAction();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveSeason(seasonId, values), () => router.refresh());
      }}
    >
      <Panel title="Season details">
        <FieldShell id="sd-name" label="Name" required error={errors.name}>
          <input id="sd-name" value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} className={inputClass} />
        </FieldShell>
        <div className="grid gap-5 sm:grid-cols-2">
          <FieldShell id="sd-start" label="Starts" error={errors.start_date}>
            <input id="sd-start" type="date" value={values.start_date} onChange={(e) => setValues({ ...values, start_date: e.target.value })} className={inputClass} />
          </FieldShell>
          <FieldShell id="sd-end" label="Ends" error={errors.end_date}>
            <input id="sd-end" type="date" value={values.end_date} onChange={(e) => setValues({ ...values, end_date: e.target.value })} className={inputClass} />
          </FieldShell>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button className="btn bg-magenta text-white" disabled={pending}>
            {pending ? "Saving…" : "Save details"}
          </button>
          <ResultLine result={result} />
        </div>
      </Panel>
    </form>
  );
}

export function NewSeasonWizard({ seasons }: { seasons: { id: string; name: string; is_current: boolean }[] }) {
  const router = useRouter();
  const current = seasons.find((s) => s.is_current) ?? seasons[0];
  const [v, setV] = useState<{
    name: string;
    start_date: string;
    end_date: string;
    make_current: boolean;
    copy_from: string | null;
    copy_committees: boolean;
    copy_academy: boolean;
  }>({
    name: "",
    start_date: "",
    end_date: "",
    make_current: true,
    copy_from: current?.id ?? null,
    copy_committees: true,
    copy_academy: true,
  });
  const { pending, result, run, errors } = useAction();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => createSeason(v), (r) => r.ok && router.push(`/admin/seasons/${r.id}?created=1`));
      }}
      className="space-y-6"
    >
      <Panel title="1. Name and dates">
        <FieldShell id="w-name" label="Season name" required help="Use the academic year, e.g. 2027/28." error={errors.name}>
          <input id="w-name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} className={inputClass} />
        </FieldShell>
        <div className="grid gap-5 sm:grid-cols-2">
          <FieldShell id="w-start" label="Starts" error={errors.start_date}>
            <input id="w-start" type="date" value={v.start_date} onChange={(e) => setV({ ...v, start_date: e.target.value })} className={inputClass} />
          </FieldShell>
          <FieldShell id="w-end" label="Ends" error={errors.end_date}>
            <input id="w-end" type="date" value={v.end_date} onChange={(e) => setV({ ...v, end_date: e.target.value })} className={inputClass} />
          </FieldShell>
        </div>
      </Panel>

      {seasons.length > 0 && (
        <Panel title="2. Copy structure (optional)">
          <p className="-mt-2 text-sm text-ink/70">
            Start from last season&apos;s setup. Only the structure is copied: no events, people, photos or numbers. The old season stays
            untouched in the archive.
          </p>
          <label className="block">
            <span className="mb-1 block font-semibold">Copy from</span>
            <select value={v.copy_from ?? ""} onChange={(e) => setV({ ...v, copy_from: e.target.value || null })} className={inputClass}>
              <option value="">Don&apos;t copy anything</option>
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          {v.copy_from && (
            <>
              <label className="flex min-h-11 items-center gap-3">
                <input type="checkbox" checked={v.copy_committees} onChange={(e) => setV({ ...v, copy_committees: e.target.checked })} className="size-5 accent-magenta" />
                <span className="font-semibold">Committees (names, descriptions, requirements)</span>
              </label>
              <label className="flex min-h-11 items-center gap-3">
                <input type="checkbox" checked={v.copy_academy} onChange={(e) => setV({ ...v, copy_academy: e.target.checked })} className="size-5 accent-magenta" />
                <span className="font-semibold">Academy sessions (titles, content, deliverables)</span>
              </label>
            </>
          )}
        </Panel>
      )}

      <Panel title="3. Go live">
        <label className="flex min-h-11 items-start gap-3">
          <input type="checkbox" checked={v.make_current} onChange={(e) => setV({ ...v, make_current: e.target.checked })} className="mt-1 size-5 accent-magenta" />
          <span>
            <span className="font-semibold">Make it the current season now</span>
            <span className="block text-sm text-ink/70">Visitors will see this season by default. You can switch back at any time.</span>
          </span>
        </label>
        <div className="flex flex-wrap items-center gap-4">
          <button className="btn bg-magenta text-white" disabled={pending}>
            {pending ? "Creating…" : "Create season"}
          </button>
          <ResultLine result={result} />
        </div>
      </Panel>
    </form>
  );
}
