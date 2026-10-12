"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Close, Menu } from "@/components/icons";

type Item = { href: string; label: string };

/** Phone menu: the call to action first, then main pages as rows, then the rest as smaller buttons. */
export function MobileMenu({
  cta,
  primary,
  secondary,
  labels,
}: {
  cta: Item;
  primary: Item[];
  secondary: Item[];
  labels: { menu: string; close: string; more: string };
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const current = (href: string) => (pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined);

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
          className="fixed inset-x-0 top-[67px] bottom-0 overflow-y-auto border-t-[3px] border-ink bg-indigo px-4 pt-5 pb-10"
        >
          <Link href={cta.href} aria-current={current(cta.href)} className="btn w-full bg-magenta text-lg text-white">
            {cta.label}
            <ArrowRight size={20} />
          </Link>

          <ul className="mt-6 divide-y divide-white/15 border-y border-white/15">
            {primary.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={current(item.href)}
                  className="group flex min-h-14 items-center justify-between gap-3 font-display text-2xl font-extrabold text-white hover:text-pink aria-[current=page]:text-pink"
                >
                  {item.label}
                  <ArrowRight size={22} className="shrink-0 text-white/40 transition-transform group-hover:translate-x-1 group-hover:text-pink rtl:group-hover:-translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>

          {secondary.length > 0 && (
            <>
              <p className="mt-8 text-xs font-extrabold tracking-[0.14em] text-pink uppercase">{labels.more}</p>
              <ul className="mt-3 grid grid-cols-2 gap-2.5">
                {secondary.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={current(item.href)}
                      className="flex h-full min-h-12 items-center rounded-xl border-2 border-white/25 px-3 py-2 leading-tight font-semibold text-white hover:border-pink hover:text-pink aria-[current=page]:border-pink aria-[current=page]:text-pink"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </nav>
      )}
    </>
  );
}
