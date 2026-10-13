"use client";

import { Plus, Trash } from "@/components/icons";
import type { PageBlock } from "@/lib/types";
import { inputClass } from "./form-controls";
import { ImageField } from "./image-field";
import { SortableList } from "./sortable";

export function BlocksEditor({ value, onChange }: { value: PageBlock[]; onChange: (v: PageBlock[]) => void }) {
  const update = (id: string, patch: Partial<PageBlock>) =>
    onChange(value.map((b) => (b.id === id ? { ...b, ...patch } : b)));

  return (
    <div className="space-y-4">
      <SortableList
        items={value}
        onChange={onChange}
        getKey={(b) => b.id}
        label={(b, i) => b.heading || `section ${i + 1}`}
        renderItem={(block, i) => (
          <div className="space-y-2 rounded-xl border-2 border-ink/20 bg-white p-3">
            <input
              aria-label={`Section ${i + 1} heading`}
              value={block.heading ?? ""}
              onChange={(e) => update(block.id, { heading: e.target.value })}
              placeholder="Section heading"
              className={`${inputClass} font-semibold`}
            />
            <textarea
              aria-label={`Section ${i + 1} text`}
              value={block.body ?? ""}
              onChange={(e) => update(block.id, { body: e.target.value })}
              placeholder="Text. Use **bold**, lists with - , and [links](https://…)."
              rows={5}
              className={inputClass}
            />
            <fieldset className="space-y-2 rounded-lg bg-lavender p-3">
              <legend className="px-1 text-sm font-semibold">
                In Arabic <span className="font-normal text-ink/70">(optional: shown on the Arabic site; empty shows the English)</span>
              </legend>
              <input
                aria-label={`Section ${i + 1} heading in Arabic`}
                dir="rtl"
                lang="ar"
                value={block.heading_ar ?? ""}
                onChange={(e) => update(block.id, { heading_ar: e.target.value })}
                placeholder="عنوان القسم"
                className={`${inputClass} font-semibold`}
              />
              <textarea
                aria-label={`Section ${i + 1} text in Arabic`}
                dir="rtl"
                lang="ar"
                value={block.body_ar ?? ""}
                onChange={(e) => update(block.id, { body_ar: e.target.value })}
                placeholder="النص"
                rows={5}
                className={inputClass}
              />
            </fieldset>
            <ImageField
              id={`block-${block.id}-photo`}
              folder="pages"
              path={block.image_path ?? null}
              alt={block.image_alt ?? ""}
              maxEdge={2000}
              help="Optional photo for this section. Shown next to the text."
              onChange={({ path, alt }) => update(block.id, { image_path: path, image_alt: alt })}
            />
            <button
              type="button"
              onClick={() => onChange(value.filter((b) => b.id !== block.id))}
              className="flex min-h-11 items-center gap-1 text-sm font-semibold text-magenta"
            >
              <Trash size={18} /> Remove section
            </button>
          </div>
        )}
      />
      <button
        type="button"
        className="btn bg-white text-ink"
        onClick={() => onChange([...value, { id: crypto.randomUUID(), heading: "", body: "" }])}
      >
        <Plus /> Add section
      </button>
    </div>
  );
}
