"use client";

import Link from "next/link";
import { Eye, Plus } from "@/components/icons";
import type { SaveIntent } from "@/lib/admin/actions";
import { StatusPill } from "./form-controls";

/** Sticky bottom bar: always reachable on phones after a long form. */
export function SaveBar({
  status,
  pending,
  onSave,
  previewHref,
  message,
  error,
  hasStatus = true,
  addAnother,
}: {
  status: "draft" | "published" | null;
  pending: SaveIntent | null;
  onSave: (intent: SaveIntent) => void;
  previewHref?: string | null;
  message?: string | null;
  error?: string | null;
  hasStatus?: boolean;
  /** Shown after a successful save, so adding several items in a row is one click each. */
  addAnother?: { href: string; label: string } | null;
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-8 border-t-2 border-ink bg-white/95 px-4 py-3 backdrop-blur-none sm:mx-0 sm:rounded-2xl sm:border-2">
      <div className="flex flex-wrap items-center gap-3">
        {hasStatus && <StatusPill status={status ?? "draft"} />}
        <div role="status" aria-live="polite" className="min-w-0 flex-1 text-sm font-semibold">
          {error ? <span className="text-magenta">{error}</span> : message ? <span className="text-indigo">{message}</span> : null}
        </div>
        {addAnother && (
          <Link href={addAnother.href} className="btn bg-lavender text-indigo">
            <Plus size={18} /> {addAnother.label}
          </Link>
        )}
        {previewHref && (
          <Link href={previewHref} target="_blank" className="inline-flex min-h-11 items-center gap-1.5 px-2 font-semibold text-indigo underline underline-offset-4">
            <Eye size={20} /> Preview
          </Link>
        )}
        {hasStatus ? (
          <>
            <button type="button" className="btn bg-white text-ink" disabled={pending !== null} onClick={() => onSave("draft")}>
              {pending === "draft" ? "Saving…" : status === "published" ? "Unpublish" : "Save draft"}
            </button>
            <button type="button" className="btn bg-magenta text-white" disabled={pending !== null} onClick={() => onSave("publish")}>
              {pending === "publish" ? "Publishing…" : status === "published" ? "Save & keep published" : "Publish"}
            </button>
          </>
        ) : (
          <button type="button" className="btn bg-magenta text-white" disabled={pending !== null} onClick={() => onSave("save")}>
            {pending ? "Saving…" : "Save"}
          </button>
        )}
      </div>
    </div>
  );
}
