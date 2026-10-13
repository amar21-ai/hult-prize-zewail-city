"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Check } from "@/components/icons";
import { refreshBadges } from "@/components/admin/admin-nav";
import type { ActionResult } from "@/lib/admin/errors";
import { markForwarded, markRegistrationsSeen, moderatePost, setBoardOpen } from "./actions";

const btn = "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold disabled:opacity-50";

export function ModerateButtons({ id, status }: { id: string; status: "pending" | "approved" | "rejected" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  const run = (next: "approved" | "rejected" | "pending", note?: string) =>
    start(async () => {
      const r = await moderatePost(id, next, note);
      setResult(r);
      if (r.ok) {
        router.refresh();
        refreshBadges();
      }
    });

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      {status !== "approved" && (
        <button type="button" className={`${btn} bg-magenta text-white`} disabled={pending} onClick={() => run("approved")}>
          <Check size={18} /> Approve
        </button>
      )}
      <button
        type="button"
        className={`${btn} bg-lavender text-magenta`}
        disabled={pending}
        onClick={() => {
          const note = prompt(status === "approved" ? "Remove from the board? Optional note for other admins:" : "Reject this post? Optional note for other admins:");
          if (note !== null) run("rejected", note);
        }}
      >
        {status === "approved" ? "Remove from board" : "Reject"}
      </button>
      {result && !result.ok && <p className="text-sm font-semibold text-magenta">{result.error}</p>}
    </div>
  );
}

export function BoardToggle({ seasonId, open }: { seasonId: string; open: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  return (
    <div className="space-y-3">
      <p>
        The board is <strong>{open ? "open" : "closed"}</strong> for new posts. {open ? "Close it once teams have formed." : "People can still register their interest."}
      </p>
      <button
        type="button"
        className={`btn ${open ? "bg-white text-ink" : "bg-magenta text-white"}`}
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await setBoardOpen(seasonId, !open);
            setResult(r);
            router.refresh();
          })
        }
      >
        {open ? "Close the board" : "Open the board"}
      </button>
      {result && <p className={`text-sm font-semibold ${result.ok ? "text-indigo" : "text-magenta"}`}>{result.ok ? result.message : result.error}</p>}
    </div>
  );
}

export function ForwardButton({ id, forwarded }: { id: string; forwarded: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={`${btn} ${forwarded ? "text-ink/70" : "bg-indigo text-white"}`}
      disabled={pending}
      onClick={() =>
        start(async () => {
          await markForwarded(id, !forwarded);
          router.refresh();
        })
      }
    >
      {forwarded ? "Forwarded ✓ (undo)" : "Mark as forwarded"}
    </button>
  );
}

/** Marks registrations as seen once the tab is open, then updates the menu counter. */
export function MarkRegistrationsSeen() {
  useEffect(() => {
    markRegistrationsSeen().then(refreshBadges, () => {});
  }, []);
  return null;
}
