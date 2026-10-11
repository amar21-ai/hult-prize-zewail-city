"use client";

/* eslint-disable @next/next/no-img-element -- admin previews of fresh uploads */
import { useRef, useState } from "react";
import { Star, Trash, Upload } from "@/components/icons";
import { isImageFile, uploadImage } from "@/lib/image-client";
import { mediaUrl } from "@/lib/media";
import { inputClass } from "./form-controls";
import { SortableList } from "./sortable";

export type GalleryItem = {
  key: string;
  id?: string;
  path: string;
  width: number | null;
  height: number | null;
  alt: string;
  caption: string;
  show_publicly: boolean;
};

type Pending = { key: string; name: string; status: "working" | "error"; message?: string };

/**
 * Event photos: drop or pick many files, each is compressed on the device and
 * uploaded straight to storage. Alt text is required per photo, the order can
 * be changed, and one photo is the cover.
 */
export function GalleryUploader({
  folder,
  items,
  onChange,
  coverPath,
  onCoverChange,
  errors,
  withConsent = true,
  showCover = true,
}: {
  showCover?: boolean;
  /** Per-photo public consent. Off where the parent item has its own consent flag. */
  withConsent?: boolean;
  folder: string;
  items: GalleryItem[];
  onChange: (items: GalleryItem[]) => void;
  coverPath: string | null;
  onCoverChange: (path: string | null) => void;
  errors: Record<string, string>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const [dragging, setDragging] = useState(false);
  // Consent must be given explicitly: unticked photos stay private.
  const [consent, setConsent] = useState(!withConsent);
  const privateCount = withConsent ? items.filter((i) => !i.show_publicly).length : 0;
  // Keep the latest list for async uploads that finish one by one.
  const latest = useRef(items);
  latest.current = items;

  const latestCover = useRef(coverPath);
  latestCover.current = coverPath;

  async function addFiles(files: FileList | File[]) {
    const list = Array.from(files);
    const jobs = list.map((file) => ({ file, key: crypto.randomUUID() }));
    setPending((p) => [...p, ...jobs.map((j) => ({ key: j.key, name: j.file.name, status: "working" as const }))]);

    // Uploads finish out of order (small files first), but photos must appear
    // in the order they were picked. Hold results and flush them in sequence.
    const done: (GalleryItem | null | undefined)[] = new Array(jobs.length);
    let flushed = 0;
    const flush = () => {
      const ready: GalleryItem[] = [];
      while (flushed < jobs.length && done[flushed] !== undefined) {
        const item = done[flushed++];
        if (item) ready.push(item);
      }
      if (!ready.length) return;
      const next = [...latest.current, ...ready];
      latest.current = next;
      onChange(next);
      if (showCover && !latestCover.current) {
        latestCover.current = next[0].path;
        onCoverChange(next[0].path);
      }
      setPending((p) => p.filter((x) => !ready.some((r) => r.key === x.key)));
    };

    // Two at a time keeps phones responsive on slow connections.
    let cursor = 0;
    const worker = async () => {
      while (cursor < jobs.length) {
        const index = cursor++;
        const { file, key } = jobs[index];
        try {
          if (!isImageFile(file)) throw new Error(`"${file.name}" isn't a photo.`);
          const uploaded = await uploadImage(file, folder);
          done[index] = {
            key,
            path: uploaded.path,
            width: uploaded.width,
            height: uploaded.height,
            alt: "",
            caption: "",
            show_publicly: consent,
          };
        } catch (e) {
          done[index] = null;
          setPending((p) => p.map((x) => (x.key === key ? { ...x, status: "error", message: (e as Error).message } : x)));
        }
        flush();
      }
    };
    await Promise.all([worker(), worker()]);
  }

  function update(key: string, patch: Partial<GalleryItem>) {
    onChange(items.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  }

  function remove(item: GalleryItem) {
    const next = items.filter((i) => i.key !== item.key);
    onChange(next);
    if (coverPath === item.path) onCoverChange(next[0]?.path ?? null);
  }

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
          dragging ? "border-magenta bg-pink/10" : "border-ink/40 bg-lavender"
        }`}
      >
        <Upload size={32} className="text-indigo" />
        <p className="font-semibold">Drag photos here, or</p>
        <button type="button" className="btn bg-indigo text-white" onClick={() => input.current?.click()}>
          Choose photos
        </button>
        <p className="text-sm text-ink/70">Pick as many as you like. They&apos;re shrunk on your device before uploading.</p>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          aria-label="Choose photos"
          onChange={(e) => {
            if (e.target.files?.length) addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {withConsent && (
      <label className="flex min-h-11 items-start gap-3 rounded-xl bg-white p-3">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-1 size-5 accent-magenta"
        />
        <span>
          <span className="font-semibold">People in new photos agreed to appear publicly.</span>
          <span className="block text-sm text-ink/70">
            Tick this before uploading if everyone shown agreed. Without it, photos stay private (visible only here). You
            can change it per photo below.
          </span>
        </span>
      </label>
      )}

      {privateCount > 0 && (
        <p className="rounded-lg border-2 border-dashed border-magenta bg-white p-3 text-sm font-semibold">
          {privateCount} {privateCount === 1 ? "photo is" : "photos are"} private and won&apos;t appear on the public site.
        </p>
      )}

      {pending.length > 0 && (
        <ul className="space-y-2" aria-live="polite">
          {pending.map((p) => (
            <li key={p.key} className="flex items-center justify-between gap-3 rounded-lg bg-white p-3 text-sm">
              <span className="truncate">{p.name}</span>
              {p.status === "working" ? (
                <span className="shrink-0 font-semibold text-indigo">Uploading…</span>
              ) : (
                <span className="flex shrink-0 items-center gap-2 font-semibold text-magenta">
                  {p.message}
                  <button
                    type="button"
                    className="underline"
                    onClick={() => setPending((all) => all.filter((x) => x.key !== p.key))}
                  >
                    Dismiss
                  </button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {items.length > 0 && (
        <SortableList
          items={items}
          onChange={onChange}
          getKey={(i) => i.key}
          label={(_, i) => `photo ${i + 1}`}
          renderItem={(item, i) => {
            const altError = errors[`images.${i}.alt`];
            const isCover = showCover && coverPath === item.path;
            return (
              <div className={`flex flex-col gap-3 rounded-xl border-2 bg-white p-3 sm:flex-row ${isCover ? "border-magenta" : "border-ink/20"}`}>
                <div className="relative w-full shrink-0 sm:w-40">
                  <img
                    src={mediaUrl(item.path) ?? ""}
                    alt=""
                    className="aspect-[4/3] w-full rounded-lg object-cover"
                    loading="lazy"
                  />
                  {isCover && (
                    <span className="absolute start-2 top-2 rounded-md bg-magenta px-2 py-0.5 text-xs font-bold text-white uppercase">
                      Cover
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <label htmlFor={`alt-${item.key}`} className="mb-1 block text-sm font-semibold">
                      Describe photo {i + 1} <span className="text-magenta">*</span>
                      <span className="block font-normal text-ink/70">Not shown on the page: read aloud to blind visitors. Say what is happening.</span>
                    </label>
                    <input
                      id={`alt-${item.key}`}
                      value={item.alt}
                      onChange={(e) => update(item.key, { alt: e.target.value })}
                      placeholder="e.g. Teams sketching ideas on a whiteboard"
                      aria-invalid={Boolean(altError)}
                      className={inputClass}
                    />
                    {altError && <p className="mt-1 text-sm font-semibold text-magenta">{altError}</p>}
                  </div>
                  <input
                    aria-label={`Caption for photo ${i + 1} (optional)`}
                    value={item.caption}
                    onChange={(e) => update(item.key, { caption: e.target.value })}
                    placeholder="Caption (optional)"
                    className={inputClass}
                  />
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    {showCover && (
                    <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
                      <input
                        type="radio"
                        name="cover"
                        checked={isCover}
                        onChange={() => onCoverChange(item.path)}
                        className="size-5 accent-magenta"
                      />
                      <Star size={18} /> Cover photo
                    </label>
                    )}
                    {withConsent && (
                    <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
                      <input
                        type="checkbox"
                        checked={item.show_publicly}
                        onChange={(e) => update(item.key, { show_publicly: e.target.checked })}
                        className="size-5 accent-magenta"
                      />
                      Show publicly
                    </label>
                    )}
                    <button
                      type="button"
                      onClick={() => remove(item)}
                      className="ms-auto flex min-h-11 items-center gap-1 text-sm font-semibold text-magenta"
                    >
                      <Trash size={18} /> Remove
                    </button>
                  </div>
                </div>
              </div>
            );
          }}
        />
      )}
    </div>
  );
}
