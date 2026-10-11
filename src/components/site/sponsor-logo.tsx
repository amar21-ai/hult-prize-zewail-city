import Image from "next/image";
import { mediaUrl } from "@/lib/media";
import type { Sponsor } from "@/lib/types";

/** Logo tile (or the name set in type when there's no logo). Links out when a website is set. */
export function SponsorLogo({ sponsor, size = "md" }: { sponsor: Sponsor; size?: "md" | "lg" }) {
  const logo = mediaUrl(sponsor.logo_path);
  const box = size === "lg" ? "h-32 sm:h-40" : "h-24";
  const inner = (
    <span className={`relative flex ${box} items-center justify-center rounded-[var(--radius)] border-[3px] border-ink bg-white p-4 transition-transform duration-150 group-hover:-translate-y-1`}>
      {logo ? (
        <Image src={logo} alt={sponsor.name} fill sizes={size === "lg" ? "(min-width: 768px) 33vw, 100vw" : "200px"} className="object-contain p-4" />
      ) : (
        <span className="text-center font-display text-2xl font-extrabold text-indigo">{sponsor.name}</span>
      )}
    </span>
  );
  return sponsor.website ? (
    <a href={sponsor.website} target="_blank" rel="noopener noreferrer" className="group block" aria-label={logo ? sponsor.name : undefined}>
      {inner}
    </a>
  ) : (
    <div className="group">{inner}</div>
  );
}
