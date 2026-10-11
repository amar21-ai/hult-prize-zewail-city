"use client";

import { useMemo, useState, type ReactNode } from "react";

/**
 * Client-side filters over server-rendered cards: the page stays static and
 * filtering is instant. Cards are passed in already rendered.
 */
export function EventsBrowser({
  items,
  types,
  seasons,
  defaultSeason,
  labels,
}: {
  items: { id: string; type: string; season: string; node: ReactNode; featureNode: ReactNode }[];
  types: { value: string; label: string }[];
  seasons: { value: string; label: string }[];
  defaultSeason: string;
  labels: { type: string; season: string; all: string; emptyFiltered: string };
}) {
  const [type, setType] = useState("all");
  const [season, setSeason] = useState(defaultSeason);

  const visible = useMemo(
    () => items.filter((i) => (type === "all" || i.type === type) && (season === "all" || i.season === season)),
    [items, type, season],
  );

  const chip = (active: boolean) =>
    `inline-flex min-h-11 items-center rounded-full border-[3px] border-ink px-4 font-bold transition-transform duration-100 active:translate-y-0.5 ${
      active ? "bg-ink text-white" : "bg-white hover:bg-lavender"
    }`;

  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <fieldset>
          <legend className="sr-only">{labels.type}</legend>
          <div className="flex flex-wrap gap-2">
            {[{ value: "all", label: labels.all }, ...types].map((t) => (
              <button key={t.value} type="button" aria-pressed={type === t.value} onClick={() => setType(t.value)} className={chip(type === t.value)}>
                {t.label}
              </button>
            ))}
          </div>
        </fieldset>
        {seasons.length > 1 && (
          <label className="flex items-center gap-2 font-bold">
            {labels.season}
            <select
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              className="min-h-11 rounded-full border-[3px] border-ink bg-white px-4 font-bold"
            >
              <option value="all">{labels.all}</option>
              {seasons.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="mt-12 font-display text-3xl font-extrabold text-indigo/60">{labels.emptyFiltered}</p>
      ) : (
        <ul className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item, i) => (
            <li key={item.id} className={i === 0 ? "sm:col-span-2" : i % 5 === 3 ? "lg:mt-10" : ""}>
              {i === 0 ? item.featureNode : item.node}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
