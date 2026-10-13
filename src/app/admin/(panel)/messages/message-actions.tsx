"use client";

import { useTransition } from "react";
import { refreshBadges } from "@/components/admin/admin-nav";
import { deleteMessage, markRead } from "./actions";

const btn = "inline-flex min-h-11 items-center rounded-lg px-2.5 text-sm font-semibold hover:bg-lavender disabled:opacity-50";

export function MessageActions({ id, read, canDelete }: { id: string; read: boolean; canDelete: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="mt-3 flex flex-wrap gap-1">
      <button type="button" className={btn} disabled={pending} onClick={() => start(async () => { await markRead(id, !read); refreshBadges(); })}>
        {read ? "Mark as unread" : "Mark as read"}
      </button>
      {canDelete && (
        <button
          type="button"
          className={`${btn} text-magenta`}
          disabled={pending}
          onClick={() => confirm("Delete this message permanently?") && start(async () => { await deleteMessage(id); refreshBadges(); })}
        >
          Delete
        </button>
      )}
    </div>
  );
}
