"use client";

/* eslint-disable @next/next/no-img-element -- local object URL being cropped */
import { useEffect, useRef, useState } from "react";

const OUTPUT = 800; // px, square. Portraits are shown at 80–400px.
const MAX_ZOOM = 4;

type Source = { url: string; width: number; height: number; bitmap: ImageBitmap };

/**
 * Square crop for portraits: drag (or arrow keys) to move, slider (or wheel)
 * to zoom. The circle shows what the team chart keeps; the full square is
 * what other pages show. Resolves with an 800×800 PNG, or null on cancel.
 */
export function PhotoCropper({ source, onDone }: { source: Blob; onDone: (result: Blob | null) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [img, setImg] = useState<Source | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState(320);
  const [zoom, setZoom] = useState(1);
  // The point of the photo (as a fraction of its width/height) under the frame's centre.
  const [center, setCenter] = useState({ x: 0.5, y: 0.5 });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
    let url = "";
    let bitmap: ImageBitmap | null = null;
    createImageBitmap(source, { imageOrientation: "from-image" })
      .then((b) => {
        bitmap = b;
        url = URL.createObjectURL(source);
        setImg({ url, width: b.width, height: b.height, bitmap: b });
      })
      .catch(() => setError("This browser can't read that photo. Try a JPG or PNG."));
    return () => {
      if (url) URL.revokeObjectURL(url);
      bitmap?.close();
    };
  }, [source]);

  useEffect(() => {
    if (!frame.current) return;
    const ro = new ResizeObserver(([entry]) => setView(entry.contentRect.width));
    ro.observe(frame.current);
    return () => ro.disconnect();
  }, [img]);

  // Displayed scale: at zoom 1 the photo's short side exactly fills the frame.
  const scale = img ? (view / Math.min(img.width, img.height)) * zoom : 1;

  function clamp(c: { x: number; y: number }, z = zoom) {
    if (!img) return c;
    const s = (view / Math.min(img.width, img.height)) * z;
    const hx = view / 2 / (img.width * s);
    const hy = view / 2 / (img.height * s);
    return { x: Math.min(1 - hx, Math.max(hx, c.x)), y: Math.min(1 - hy, Math.max(hy, c.y)) };
  }

  function move(dx: number, dy: number) {
    if (!img) return;
    setCenter((c) => clamp({ x: c.x - dx / (img.width * scale), y: c.y - dy / (img.height * scale) }));
  }

  function setZoomClamped(z: number) {
    const next = Math.min(MAX_ZOOM, Math.max(1, z));
    setZoom(next);
    setCenter((c) => clamp(c, next));
  }

  async function confirm() {
    if (!img) return;
    setBusy(true);
    const size = Math.min(img.width, img.height) / zoom; // crop side, in source pixels
    const out = Math.round(Math.min(OUTPUT, size));
    const canvas = document.createElement("canvas");
    canvas.width = out;
    canvas.height = out;
    const ctx = canvas.getContext("2d");
    if (!ctx) return setError("This browser can't process images.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img.bitmap, center.x * img.width - size / 2, center.y * img.height - size / 2, size, size, 0, 0, out, out);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    close(blob);
  }

  function close(result: Blob | null) {
    dialog.current?.close();
    onDone(result);
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="crop-title"
      onCancel={(e) => {
        e.preventDefault();
        close(null);
      }}
      className="m-auto w-[min(92vw,26rem)] rounded-2xl border-[3px] border-ink bg-white p-5 shadow-[6px_6px_0_0_var(--ink)] backdrop:bg-ink/60"
    >
      <h2 id="crop-title" className="text-xl font-extrabold text-indigo">
        Position the photo
      </h2>
      <p className="mt-1 text-sm text-ink/70">Drag to move, use the slider to zoom. Keep the face inside the circle.</p>

      {error ? (
        <p className="mt-4 font-semibold text-magenta">{error}</p>
      ) : (
        <div
          ref={frame}
          tabIndex={0}
          role="application"
          aria-label="Photo position. Drag, or use the arrow keys to move."
          className="relative mt-4 aspect-square w-full cursor-grab touch-none overflow-hidden rounded-xl bg-lavender select-none focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-magenta active:cursor-grabbing"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            move(e.clientX - drag.current.x, e.clientY - drag.current.y);
            drag.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onWheel={(e) => setZoomClamped(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 40 : 10;
            const keys: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
            if (keys[e.key]) {
              e.preventDefault();
              move(...keys[e.key]);
            }
          }}
        >
          {img && (
            <img
              src={img.url}
              alt=""
              draggable={false}
              className="pointer-events-none absolute top-0 left-0 max-w-none origin-top-left"
              style={{
                width: img.width * scale,
                height: img.height * scale,
                transform: `translate(${view / 2 - center.x * img.width * scale}px, ${view / 2 - center.y * img.height * scale}px)`,
              }}
            />
          )}
          {/* Circle guide: the team chart shows this part. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full border-2 border-white shadow-[0_0_0_999px_rgba(28,27,46,0.45)]" />
        </div>
      )}

      <label htmlFor="crop-zoom" className="mt-4 block text-sm font-semibold">
        Zoom
      </label>
      <input
        id="crop-zoom"
        type="range"
        min={1}
        max={MAX_ZOOM}
        step={0.01}
        value={zoom}
        disabled={!img}
        onChange={(e) => setZoomClamped(Number(e.target.value))}
        className="w-full accent-magenta"
      />

      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <button type="button" className="btn bg-white text-ink" onClick={() => close(null)}>
          Cancel
        </button>
        <button type="button" className="btn bg-magenta text-white" disabled={!img || busy} onClick={confirm}>
          {busy ? "Saving…" : "Use this photo"}
        </button>
      </div>
    </dialog>
  );
}
