"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Copy, Restore, Trash } from "@/components/icons";
import {
  deleteForever,
  duplicateItem,
  restoreItem,
  setStatus,
  trashItem,
  type ActionResult,
} from "@/lib/admin/actions";

const btn =
  "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold hover:bg-lavender disabled:opacity-50";

export function RowActions({
  table,
  id,
  status,
  editBase,
  canTrash = true,
  duplicable = false,
}: {
  table: string;
  id: string;
  status?: "draft" | "published" | null;
  editBase: string;
  canTrash?: boolean;
  duplicable?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [note, setNote] = useState<ActionResult | null>(null);

  const run = (fn: () => Promise<ActionResult>, after?: (r: ActionResult) => void) =>
    start(async () => {
      const r = await fn();
      setNote(r);
      if (r.ok) {
        after?.(r);
        router.refresh();
      }
    });

  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      {status && (
        <button
          type="button"
          className={btn}
          disabled={pending}
          onClick={() => run(() => setStatus(table, id, status === "published" ? "draft" : "published"))}
        >
          {status === "published" ? "Unpublish" : "Publish"}
        </button>
      )}
      {duplicable && (
        <button
          type="button"
          className={btn}
          disabled={pending}
          onClick={() => run(() => duplicateItem(table, id), (r) => r.ok && r.id && router.push(`${editBase}/${r.id}`))}
        >
          <Copy size={18} /> Duplicate
        </button>
      )}
      {canTrash && (
        <button
          type="button"
          className={`${btn} text-magenta`}
          disabled={pending}
          onClick={() => {
            if (confirm("Move this to Trash? You can restore it for 30 days.")) run(() => trashItem(table, id));
          }}
        >
          <Trash size={18} /> Trash
        </button>
      )}
      {note && !note.ok && (
        <p role="alert" className="basis-full text-end text-sm font-semibold text-magenta">
          {note.error}
        </p>
      )}
    </div>
  );
}

export function TrashActions({ table, id, canDeleteForever }: { table: string; id: string; canDeleteForever: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (fn: () => Promise<ActionResult>) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error);
      else router.refresh();
    });

  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      <button type="button" className={btn} disabled={pending} onClick={() => run(() => restoreItem(table, id))}>
        <Restore size={18} /> Restore
      </button>
      {canDeleteForever && (
        <button
          type="button"
          className={`${btn} text-magenta`}
          disabled={pending}
          onClick={() => {
            if (confirm("Delete permanently? This can't be undone.")) run(() => deleteForever(table, id));
          }}
        >
          Delete forever
        </button>
      )}
      {error && (
        <p role="alert" className="basis-full text-end text-sm font-semibold text-magenta">
          {error}
        </p>
      )}
    </div>
  );
}
