"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Link as LinkIcon } from "@/components/icons";
import { contactHref } from "@/lib/find-a-team";
import { localePath, type Locale } from "@/lib/i18n";
import type { SeekerKind, TeamSeeker } from "@/lib/types";

type Labels = {
  kinds: Record<SeekerKind, string>;
  all: string;
  search: string;
  lookingFor: string;
  contactRelay: string;
  contactLinkedin: string;
  contactInstagram: string;
  emptyFiltered: string;
  count: string;
};

const CARD_TONES = ["bg-white", "bg-lavender", "bg-white", "bg-white"];

export function BoardBrowser({ posts, labels, lang }: { posts: TeamSeeker[]; labels: Labels; lang: Locale }) {
  const [kind, setKind] = useState<"all" | SeekerKind>("all");
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      if (kind !== "all" && p.kind !== kind) return false;
      if (!q) return true;
      return [p.display_name, p.school, p.looking_for, p.about, ...p.interests].some((s) => s?.toLowerCase().includes(q));
    });
  }, [posts, kind, query]);

  const chip = (active: boolean) =>
    `inline-flex min-h-11 items-center rounded-full border-[3px] border-ink px-4 font-bold transition-transform duration-100 active:translate-y-0.5 ${
      active ? "bg-ink text-white" : "bg-white hover:bg-lavender"
    }`;

  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <fieldset>
          <legend className="sr-only">{labels.lookingFor}</legend>
          <div className="flex flex-wrap gap-2">
            {(["all", "looking_for_members", "looking_for_team"] as const).map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={chip(kind === k)}>
                {k === "all" ? labels.all : labels.kinds[k]}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="w-full lg:w-80">
          <span className="sr-only">{labels.search}</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={labels.search}
            className="min-h-11 w-full rounded-full border-[3px] border-ink bg-white px-4 font-semibold placeholder:text-ink/60"
          />
        </label>
      </div>
      <p className="mt-4 text-sm font-semibold text-ink/75" aria-live="polite">
        {visible.length} {labels.count}
      </p>

      {visible.length === 0 ? (
        <p className="mt-10 font-display text-3xl font-extrabold text-indigo/70">{labels.emptyFiltered}</p>
      ) : (
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((p, i) => {
            const href = contactHref(p.contact_method, p.contact_value);
            const team = p.kind === "looking_for_members";
            return (
              <li key={p.id} className={i % 3 === 1 ? "lg:mt-8" : ""}>
                <article
                  className={`sticker flex h-full flex-col p-5 ${CARD_TONES[i % CARD_TONES.length]}`}
                  style={{ transform: `rotate(${[0, 0.8, -0.6, 0][i % 4]}deg)` }}
                >
                  <span className={`stamp w-fit ${team ? "bg-indigo text-white" : "text-indigo"}`}>{labels.kinds[p.kind]}</span>
                  <h2 dir="auto" className="mt-4 text-2xl font-extrabold text-indigo">{p.display_name}</h2>
                  {p.school && <p className="font-semibold text-ink/80">{p.school}</p>}
                  <p className="mt-4">
                    <span className="block text-xs font-extrabold tracking-[0.12em] text-indigo uppercase">{labels.lookingFor}</span>
                    <span dir="auto" className="mt-1 block text-lg">{p.looking_for}</span>
                  </p>
                  {p.about && (
                    <p dir="auto" className="mt-3 text-ink/85">
                      {p.about}
                    </p>
                  )}
                  {p.interests.length > 0 && (
                    <ul className="mt-4 flex flex-wrap gap-1.5">
                      {p.interests.map((tag) => (
                        <li key={tag}>
                          <button
                            type="button"
                            onClick={() => setQuery(tag)}
                            className="inline-flex min-h-11 items-center rounded-full border-2 border-ink bg-white px-3 text-sm font-bold hover:bg-pink"
                          >
                            {tag}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-auto pt-5">
                    {p.contact_method === "relay" ? (
                      <Link href={localePath(lang, `/find-a-team/message/${p.id}`)} className="btn bg-magenta text-white">
                        {labels.contactRelay} <ArrowRight size={20} />
                      </Link>
                    ) : (
                      href && (
                        <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="btn bg-white text-ink">
                          <LinkIcon size={18} /> {p.contact_method === "linkedin" ? labels.contactLinkedin : labels.contactInstagram}
                        </a>
                      )
                    )}
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
