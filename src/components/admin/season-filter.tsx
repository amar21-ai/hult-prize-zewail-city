"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Season } from "@/lib/types";

export function SeasonFilter({ seasons, value }: { seasons: Season[]; value: string | undefined }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  if (seasons.length < 2) return null;
  return (
    <label className="flex items-center gap-2 font-semibold">
      Season
      <select
        value={value}
        onChange={(e) => {
          const next = new URLSearchParams(params);
          next.set("season", e.target.value);
          router.push(`${pathname}?${next}`);
        }}
        className="min-h-11 rounded-lg border-2 border-ink/80 bg-white px-3"
      >
        {seasons.map((s) => (
          <option key={s.id} value={s.slug}>
            {s.name}
            {s.is_current ? " (current)" : ""}
          </option>
        ))}
      </select>
    </label>
  );
}
