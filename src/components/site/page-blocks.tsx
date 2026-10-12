import Image from "next/image";
import { mediaUrl } from "@/lib/media";
import type { PageBlock } from "@/lib/types";
import { Markdown } from "./markdown";

function BlockPhoto({ block, tilt }: { block: PageBlock; tilt: number }) {
  const src = mediaUrl(block.image_path ?? null);
  if (!src) return null;
  return (
    <div className="sticker relative aspect-[4/3] overflow-hidden" style={{ transform: `rotate(${tilt}deg)` }}>
      <Image src={src} alt={block.image_alt ?? ""} fill sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
    </div>
  );
}

/** Editable page sections. Alternating layouts so long pages don't feel templated.
 *  `offset` keeps the rhythm going when a page renders its sections in parts. */
export function PageBlocks({ blocks, offset = 0 }: { blocks: PageBlock[]; offset?: number }) {
  return (
    <div className="space-y-16 sm:space-y-24">
      {blocks.map((b, n) => {
        const i = n + offset;
        const accent = i % 3 === 1;
        const hasPhoto = Boolean(b.image_path);
        const heading = b.heading && (
          <h2 dir="auto" className={`text-[clamp(2rem,5vw,3.75rem)] font-extrabold ${accent ? "text-pink" : "text-indigo"}`}>
            {b.heading}
          </h2>
        );
        const body = b.body && <Markdown className={`text-xl leading-relaxed ${accent ? "mt-4 text-white" : ""}`}>{b.body}</Markdown>;

        if (accent) {
          return (
            <section key={b.id} className={`sticker -rotate-1 bg-indigo p-6 text-white sm:p-10 lg:ms-[12%] ${hasPhoto ? "grid items-center gap-8 lg:grid-cols-2" : ""}`}>
              <div>
                {heading}
                {body}
              </div>
              {hasPhoto && <BlockPhoto block={b} tilt={2} />}
            </section>
          );
        }

        // With a photo: text and photo side by side, swapping sides every other section.
        if (hasPhoto) {
          return (
            <section key={b.id} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
              <div className={i % 2 ? "lg:order-2" : ""}>
                {heading}
                {body && <div className="mt-5">{body}</div>}
              </div>
              <BlockPhoto block={b} tilt={i % 2 ? -1.5 : 1.5} />
            </section>
          );
        }

        return (
          <section key={b.id} className={`grid gap-6 lg:grid-cols-[1fr_1.4fr] ${i % 3 === 2 ? "lg:me-[8%]" : ""}`}>
            {heading}
            {body}
          </section>
        );
      })}
    </div>
  );
}
