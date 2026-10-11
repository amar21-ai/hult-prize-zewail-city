import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/site/empty-state";
import { Photo } from "@/components/site/photo";
import { SectionHeading } from "@/components/site/section-heading";
import { getGalleryPhotos } from "@/lib/data/public";
import { getDictionary } from "@/lib/i18n";

const t = getDictionary();

export const revalidate = 3600;
export const metadata: Metadata = { title: t.gallery.title, description: t.gallery.intro };

// Rhythm of tile shapes so the wall feels curated, not a uniform grid.
const SHAPES = ["col-span-2 row-span-2", "", "row-span-2", "", "col-span-2", "", "", "row-span-2"];

export default async function GalleryPage() {
  const photos = await getGalleryPhotos({ limit: 240 });

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-16">
      <SectionHeading as="h1">{t.gallery.title}</SectionHeading>
      <p className="mt-4 mb-12 max-w-2xl text-xl">{t.gallery.intro}</p>
      {photos.length === 0 ? (
        <EmptyState title={t.gallery.empty} />
      ) : (
        <ul className="grid auto-rows-[9rem] grid-flow-dense grid-cols-2 gap-3 sm:auto-rows-[11rem] md:grid-cols-4">
          {photos.map((p, i) => (
            <li key={p.id} className={SHAPES[i % SHAPES.length]}>
              <Link href={`/events/${p.event.slug}`} className="group relative block size-full">
                <Photo
                  path={p.path}
                  alt={p.alt}
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="size-full rounded-xl border-[3px] border-ink transition-transform duration-150 group-hover:-rotate-1"
                />
                <span className="absolute inset-x-2 bottom-2 truncate rounded-md bg-ink/85 px-2 py-1 text-sm font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  {t.gallery.from}: {p.event.title}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
