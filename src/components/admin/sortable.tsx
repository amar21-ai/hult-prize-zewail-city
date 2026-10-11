"use client";

import { useRef, useState, type ReactNode } from "react";
import { Drag } from "@/components/icons";

export function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/**
 * Reorderable list: drag the handle on desktop, or use the up/down buttons
 * (which also work on phones and with a keyboard).
 */
export function SortableList<T>({
  items,
  onChange,
  getKey,
  renderItem,
  label,
  className = "space-y-3",
}: {
  items: T[];
  onChange: (items: T[]) => void;
  getKey: (item: T) => string;
  renderItem: (item: T, index: number) => ReactNode;
  label: (item: T, index: number) => string;
  className?: string;
}) {
  const dragFrom = useRef<number | null>(null);
  const [over, setOver] = useState<number | null>(null);

  return (
    <ol className={className}>
      {items.map((item, i) => (
        <li
          key={getKey(item)}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(i);
          }}
          onDragLeave={() => setOver((o) => (o === i ? null : o))}
          onDrop={(e) => {
            e.preventDefault();
            if (dragFrom.current !== null) onChange(move(items, dragFrom.current, i));
            dragFrom.current = null;
            setOver(null);
          }}
          className={`flex items-start gap-2 rounded-xl ${over === i ? "outline-2 outline-dashed outline-magenta" : ""}`}
        >
          <div className="flex shrink-0 flex-col items-center gap-1 pt-1">
            <span
              draggable
              onDragStart={(e) => {
                dragFrom.current = i;
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragEnd={() => setOver(null)}
              className="hidden cursor-grab text-ink/50 sm:block"
              title="Drag to reorder"
            >
              <Drag />
            </span>
            <button
              type="button"
              onClick={() => onChange(move(items, i, i - 1))}
              disabled={i === 0}
              aria-label={`Move ${label(item, i)} up`}
              className="grid size-11 place-items-center rounded-lg border-2 border-ink/20 font-bold disabled:opacity-30 sm:size-8"
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => onChange(move(items, i, i + 1))}
              disabled={i === items.length - 1}
              aria-label={`Move ${label(item, i)} down`}
              className="grid size-11 place-items-center rounded-lg border-2 border-ink/20 font-bold disabled:opacity-30 sm:size-8"
            >
              ↓
            </button>
          </div>
          <div className="min-w-0 flex-1">{renderItem(item, i)}</div>
        </li>
      ))}
    </ol>
  );
}
