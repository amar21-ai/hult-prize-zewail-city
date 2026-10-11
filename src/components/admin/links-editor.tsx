"use client";

import { Plus, Trash } from "@/components/icons";
import { inputClass } from "./form-controls";

export type LinkItem = { label: string; url: string };

export function LinksEditor({
  name,
  value,
  onChange,
  errors,
}: {
  name: string;
  value: LinkItem[];
  onChange: (v: LinkItem[]) => void;
  errors: Record<string, string>;
}) {
  const update = (i: number, patch: Partial<LinkItem>) => onChange(value.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  return (
    <div className="space-y-3">
      {value.map((link, i) => (
        <div key={i} className="grid gap-2 rounded-xl border-2 border-ink/20 p-3 sm:grid-cols-[1fr_2fr_auto]">
          <div>
            <input
              aria-label={`Link ${i + 1} name`}
              placeholder="Name, e.g. Website"
              value={link.label}
              onChange={(e) => update(i, { label: e.target.value })}
              aria-invalid={Boolean(errors[`${name}.${i}.label`])}
              className={inputClass}
            />
            {errors[`${name}.${i}.label`] && <p className="mt-1 text-sm font-semibold text-magenta">{errors[`${name}.${i}.label`]}</p>}
          </div>
          <div>
            <input
              aria-label={`Link ${i + 1} address`}
              placeholder="https://"
              inputMode="url"
              value={link.url}
              onChange={(e) => update(i, { url: e.target.value })}
              aria-invalid={Boolean(errors[`${name}.${i}.url`])}
              className={inputClass}
            />
            {errors[`${name}.${i}.url`] && <p className="mt-1 text-sm font-semibold text-magenta">{errors[`${name}.${i}.url`]}</p>}
          </div>
          <button
            type="button"
            aria-label={`Remove link ${i + 1}`}
            onClick={() => onChange(value.filter((_, j) => j !== i))}
            className="grid size-11 place-items-center rounded-lg text-magenta hover:bg-lavender"
          >
            <Trash size={20} />
          </button>
        </div>
      ))}
      <button type="button" className="btn bg-white text-ink" onClick={() => onChange([...value, { label: "", url: "" }])}>
        <Plus /> Add link
      </button>
    </div>
  );
}
