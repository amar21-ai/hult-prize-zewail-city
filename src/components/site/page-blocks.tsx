import type { PageBlock } from "@/lib/types";
import { Markdown } from "./markdown";

/** Editable page sections. Alternating layouts so long pages don't feel templated. */
export function PageBlocks({ blocks }: { blocks: PageBlock[] }) {
  return (
    <div className="space-y-16 sm:space-y-24">
      {blocks.map((b, i) => {
        const accent = i % 3 === 1;
        return (
          <section
            key={b.id}
            className={
              accent
                ? "sticker -rotate-1 bg-indigo p-6 text-white sm:p-10 lg:ms-[12%]"
                : `grid gap-6 lg:grid-cols-[1fr_1.4fr] ${i % 3 === 2 ? "lg:me-[8%]" : ""}`
            }
          >
            {b.heading && (
              <h2 dir="auto" className={`text-[clamp(2rem,5vw,3.75rem)] font-extrabold ${accent ? "text-pink" : "text-indigo"}`}>{b.heading}</h2>
            )}
            {b.body && <Markdown className={`text-xl leading-relaxed ${accent ? "mt-4 text-white" : ""}`}>{b.body}</Markdown>}
          </section>
        );
      })}
    </div>
  );
}
