"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Disclosure menu for secondary links. Closes on Escape, outside click and navigation. */
export function MoreMenu({ label, items }: { label: string; items: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="more-menu"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 font-semibold hover:bg-lavender"
      >
        {label}
        <span aria-hidden="true" className={`text-magenta transition-transform duration-150 ${open ? "rotate-45" : ""}`}>
          +
        </span>
      </button>
      {open && (
        <ul id="more-menu" className="sticker absolute end-0 top-full mt-2 w-60 p-2">
          {items.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="flex min-h-11 items-center rounded-lg px-3 font-semibold hover:bg-lavender">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
