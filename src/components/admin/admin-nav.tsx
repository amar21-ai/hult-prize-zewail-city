"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getBadgeCounts, type BadgeCounts } from "@/app/admin/(panel)/badges";

/** Fire after anything that changes a counter (reading a message, reviewing a post). */
export const BADGES_EVENT = "admin-badges";
export const refreshBadges = () => window.dispatchEvent(new Event(BADGES_EVENT));

export function AdminNav({ items, initialCounts }: { items: { href: string; label: string }[]; initialCounts: BadgeCounts }) {
  const pathname = usePathname();
  const [counts, setCounts] = useState(initialCounts);

  // Refresh on every page change, every minute, when the tab regains focus, and on demand.
  useEffect(() => {
    let alive = true;
    const load = () =>
      getBadgeCounts()
        .then((c) => alive && setCounts(c))
        .catch(() => {});
    load();
    const timer = setInterval(load, 60_000);
    const onVisible = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(BADGES_EVENT, load);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(BADGES_EVENT, load);
    };
  }, [pathname]);

  return (
    <nav aria-label="Admin" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-1 pt-1 pb-1 sm:w-auto sm:flex-wrap">
        {items.map((item) => {
          const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          const count = counts[item.href] ?? 0;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg px-3 font-semibold ${
                  active ? "bg-indigo text-white" : "hover:bg-lavender"
                }`}
              >
                {item.label}
                {count > 0 && (
                  <>
                    <span aria-hidden="true" className="grid h-5 min-w-5 place-items-center rounded-full bg-magenta px-1.5 text-xs leading-none font-extrabold text-white tabular-nums">
                      {count > 99 ? "99+" : count}
                    </span>
                    <span className="sr-only">{`(${count} new)`}</span>
                  </>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
