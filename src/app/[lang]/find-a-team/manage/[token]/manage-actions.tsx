"use client";

import { useState, useTransition } from "react";
import { Stamp } from "@/components/ui/stamp";
import type { Dictionary } from "@/lib/i18n";
import { withdrawPost } from "../../actions";

export type ManagedPost = {
  display_name: string;
  looking_for: string;
  status: "pending" | "approved" | "rejected";
  deleted_at: string | null;
};

/**
 * Owns the whole view so the confirmation survives the server refresh that
 * follows removal (after which the post may no longer exist at all).
 */
export function ManageView({ token, post, t }: { token: string; post: ManagedPost | null; t: Dictionary["findTeam"]["manage"] }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState<null | "post" | "all">(null);

  if (done) {
    return (
      <p role="status" className="sticker mt-8 bg-pink p-6 font-display text-2xl font-extrabold">
        {done === "all" ? t.removedAll : t.removed}
      </p>
    );
  }
  if (!post) return <p className="mt-6 text-xl">{t.notFound}</p>;

  const removed = Boolean(post.deleted_at);
  return (
    <div className="mt-8 space-y-6">
      <div className="sticker bg-white p-6">
        <Stamp tone={post.status === "approved" && !removed ? "magenta" : "indigo"}>{removed ? t.status.removed : t.status[post.status]}</Stamp>
        <p className="mt-4 text-2xl font-extrabold text-indigo">{post.display_name}</p>
        <p className="mt-2 text-lg">{post.looking_for}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        {!removed && (
          <button
            type="button"
            className="btn bg-magenta text-white"
            disabled={pending}
            onClick={() =>
              start(async () => {
                if ((await withdrawPost(token, false)).ok) setDone("post");
              })
            }
          >
            {t.remove}
          </button>
        )}
        <button
          type="button"
          className="btn bg-white text-ink"
          disabled={pending}
          onClick={() =>
            start(async () => {
              if ((await withdrawPost(token, true)).ok) setDone("all");
            })
          }
        >
          {t.removeAll}
        </button>
      </div>
    </div>
  );
}
