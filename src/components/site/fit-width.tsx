"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Shrinks its content (CSS zoom) when it's wider than the space available,
 * down to `min`. Below that the parent scrolls sideways instead, so text never
 * gets too small to read.
 */
export function FitWidth({ children, min = 0.75, className = "" }: { children: React.ReactNode; min?: number; className?: string }) {
  const inner = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = inner.current;
    const outer = el?.parentElement;
    if (!el || !outer) return;
    const fit = () => {
      el.style.zoom = "1";
      const room = outer.clientWidth - parseFloat(getComputedStyle(outer).paddingInlineStart) - parseFloat(getComputedStyle(outer).paddingInlineEnd);
      const scale = Math.max(min, Math.min(1, room / el.scrollWidth));
      el.style.zoom = scale < 0.999 ? String(scale) : "";
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(outer);
    return () => ro.disconnect();
  }, [min]);

  return (
    <div ref={inner} className={className}>
      {children}
    </div>
  );
}
