import Image from "next/image";
import { mediaUrl } from "@/lib/media";

/** Cropped, confident photo that fills its box. The box sets the shape. */
export function Photo({
  path,
  alt,
  sizes,
  priority = false,
  className = "",
}: {
  path: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const src = mediaUrl(path);
  if (!src) return null;
  return (
    <div className={`relative overflow-hidden bg-lavender ${className}`}>
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
    </div>
  );
}
