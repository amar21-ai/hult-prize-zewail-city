"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Plus, Trash } from "@/components/icons";
import { inputClass } from "@/components/admin/form-controls";
import type { ActionResult } from "@/lib/admin/errors";
import { saveResults, setCompetitionPublished } from "./actions";

type Row = { key: string; id?: string; startup_id: string; placement: string; award: string; judges_note: string };

function Result({ result }: { result: ActionResult | null }) {
  return (
    <p role="status" aria-live="polite" className="text-sm font-semibold">
      {result && (result.ok ? <span className="text-indigo">{result.message}</span> : <span className="text-magenta">{result.error}</span>)}
    </p>
  );
}

export function PublishToggle({ seasonId, published }: { seasonId: string; published: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  return (
    <div className="space-y-3">
      <p>
        The Competition section is <strong>{published ? "public" : "hidden"}</strong>.{" "}
        {published ? "Visitors can see the event, finalists, results and judges." : "Switch it on when the results are ready."}
      </p>
      <button
        type="button"
        className={`btn ${published ? "bg-white text-ink" : "bg-magenta text-white"}`}
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await setCompetitionPublished(seasonId, !published);
            setResult(r);
            router.refresh();
          })
        }
      >
        {published ? "Hide the Competition section" : "Make the Competition section public"}
      </button>
      <Result result={result} />
    </div>
  );
}

export function ResultsEditor({
  eventId,
  startups,
  initial,
}: {
  eventId: string;
  startups: { value: string; label: string }[];
  initial: Omit<Row, "key">[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(() => initial.map((r) => ({ ...r, key: r.id ?? crypto.randomUUID() })));
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  const errors = result && !result.ok ? result.fieldErrors ?? {} : {};

  const update = (key: string, patch: Partial<Row>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink/70">
        Add every finalist. Placement is optional (leave empty for finalists without a ranking). Award is free text, e.g. “Campus winner”.
      </p>
      {rows.map((row, i) => (
        <fieldset key={row.key} className="space-y-3 rounded-xl border-2 border-ink/20 p-4">
          <legend className="px-1 font-bold">Finalist {i + 1}</legend>
          <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
            <label>
              <span className="mb-1 block text-sm font-semibold">Startup</span>
              <select value={row.startup_id} onChange={(e) => update(row.key, { startup_id: e.target.value })} className={inputClass}>
                <option value="">Choose…</option>
                {startups.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              {errors[`${i}.startup_id`] && <span className="mt-1 block text-sm font-semibold text-magenta">{errors[`${i}.startup_id`]}</span>}
            </label>
            <label>
              <span className="mb-1 block text-sm font-semibold">Placement</span>
              <input inputMode="numeric" value={row.placement} onChange={(e) => update(row.key, { placement: e.target.value })} className={inputClass} />
              {errors[`${i}.placement`] && <span className="mt-1 block text-sm font-semibold text-magenta">{errors[`${i}.placement`]}</span>}
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Award</span>
            <input value={row.award} onChange={(e) => update(row.key, { award: e.target.value })} className={inputClass} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Judges&apos; note (optional, shown publicly)</span>
            <textarea rows={2} value={row.judges_note} onChange={(e) => update(row.key, { judges_note: e.target.value })} className={inputClass} />
          </label>
          <button
            type="button"
            onClick={() => setRows((all) => all.filter((r) => r.key !== row.key))}
            className="flex min-h-11 items-center gap-1 text-sm font-semibold text-magenta"
          >
            <Trash size={18} /> Remove
          </button>
        </fieldset>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="btn bg-white text-ink"
          onClick={() => setRows((all) => [...all, { key: crypto.randomUUID(), startup_id: "", placement: "", award: "", judges_note: "" }])}
        >
          <Plus /> Add finalist
        </button>
        <button
          type="button"
          className="btn bg-magenta text-white"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await saveResults(
                eventId,
                rows.map(({ key: _key, ...r }) => r),
              );
              setResult(r);
              if (r.ok) router.refresh();
            })
          }
        >
          {pending ? "Saving…" : "Save results"}
        </button>
        <Result result={result} />
      </div>
    </div>
  );
}
