import { env } from "@/lib/env";

export const MEDIA_BUCKET = "media";

/** Public URL for a path in the media bucket. */
export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return `${env.supabaseUrl}/storage/v1/object/public/${MEDIA_BUCKET}/${path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}
