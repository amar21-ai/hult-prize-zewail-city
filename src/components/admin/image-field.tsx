"use client";

/* eslint-disable @next/next/no-img-element -- admin previews of fresh uploads */
import { useRef, useState } from "react";
import { Upload } from "@/components/icons";
import { isImageFile, uploadImage } from "@/lib/image-client";
import { mediaUrl } from "@/lib/media";
import { describedBy, inputClass } from "./form-controls";
import { PhotoCropper } from "./photo-cropper";

/** Single photo with required alt text (people, board members). */
export function ImageField({
  id,
  folder,
  path,
  alt,
  onChange,
  altError,
  help,
  withAlt = true,
  maxEdge = 1200,
  crop = false,
}: {
  /** Portraits: crop to a square (drag to position the face) before uploading. */
  crop?: boolean;
  withAlt?: boolean;
  maxEdge?: number;
  id: string;
  folder: string;
  path: string | null;
  alt: string;
  onChange: (next: { path: string | null; alt: string }) => void;
  altError?: string;
  help?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cropSource, setCropSource] = useState<Blob | null>(null);

  async function adjust() {
    const url = mediaUrl(path);
    if (!url) return;
    setError(null);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error();
      setCropSource(await res.blob());
    } catch {
      setError("Couldn't load the photo. Upload it again instead.");
    }
  }

  async function handle(file: File | undefined) {
    if (!file) return;
    if (!isImageFile(file)) return setError("That file isn't a photo.");
    if (crop) {
      setError(null);
      return setCropSource(file);
    }
    await upload(file);
  }

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      const { path: newPath } = await uploadImage(file, folder, maxEdge);
      onChange({ path: newPath, alt });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const url = mediaUrl(path);

  return (
    <div className="flex flex-wrap items-start gap-4">
      <div
        className="grid size-32 shrink-0 place-items-center overflow-hidden rounded-xl border-2 border-dashed border-ink/40 bg-lavender"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handle(e.dataTransfer.files[0]);
        }}
      >
        {url ? (
          <img src={url} alt="" className="size-full object-cover" />
        ) : (
          <Upload className="text-ink/40" size={32} />
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-3">
        {help && <p className="text-sm text-ink/70">{help}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn bg-white text-ink" onClick={() => input.current?.click()} disabled={busy}>
            {busy ? "Uploading…" : path ? "Replace photo" : "Choose photo"}
          </button>
          {path && crop && (
            <button type="button" className="btn bg-white text-ink" onClick={adjust} disabled={busy}>
              Adjust position
            </button>
          )}
          {path && (
            <button type="button" className="min-h-11 px-2 font-semibold text-magenta" onClick={() => onChange({ path: null, alt: "" })}>
              Remove
            </button>
          )}
        </div>
        <input
          ref={input}
          id={id}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            handle(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {error && <p className="text-sm font-semibold text-magenta">{error}</p>}
        {path && withAlt && (
          <div>
            <label htmlFor={`${id}-alt`} className="mb-1 block text-sm font-semibold">
              Describe the photo <span className="text-magenta">*</span>
            </label>
            <input
              id={`${id}-alt`}
              value={alt}
              onChange={(e) => onChange({ path, alt: e.target.value })}
              placeholder="e.g. Sara smiling, wearing a blue scarf"
              aria-invalid={Boolean(altError)}
              aria-describedby={describedBy(`${id}-alt`, undefined, altError)}
              className={inputClass}
            />
            {altError && (
              <p id={`${id}-alt-error`} className="mt-1.5 text-sm font-semibold text-magenta">
                {altError}
              </p>
            )}
          </div>
        )}
      </div>
      {cropSource && (
        <PhotoCropper
          source={cropSource}
          onDone={(blob) => {
            setCropSource(null);
            if (blob) upload(new File([blob], "photo.png", { type: "image/png" }));
          }}
        />
      )}
    </div>
  );
}
