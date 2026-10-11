"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Close, Menu } from "@/components/icons";

export function MobileMenu({
  items,
  labels,
}: {
  items: { href: string; label: string }[];
  labels: { menu: string; close: string };
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-nav"
        onClick={() => setOpen((v) => !v)}
        className="btn bg-white px-3 text-ink"
      >
        {open ? <Close /> : <Menu />}
        <span>{open ? labels.close : labels.menu}</span>
      </button>
      {open && (
        <nav
          id="mobile-nav"
          aria-label="Main"
          className="fixed inset-x-0 top-[67px] bottom-0 overflow-y-auto border-t-[3px] border-ink bg-indigo px-4 py-6"
        >
          <ul className="space-y-1">
            {items.map((item, i) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex min-h-14 items-center font-display text-4xl font-extrabold text-white hover:text-pink"
                  style={{ paddingInlineStart: `${(i % 3) * 0.75}rem` }}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  );
}
