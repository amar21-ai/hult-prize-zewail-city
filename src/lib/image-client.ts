"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { MEDIA_BUCKET } from "@/lib/media";

export const MAX_EDGE = 2000;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "image/gif", "image/avif"];

export function isImageFile(file: File) {
  return ACCEPTED.includes(file.type) || /\.(jpe?g|png|webp|heic|heif|gif|avif)$/i.test(file.name);
}

/**
 * Resize so the long side is at most 2000px and re-encode as WebP (JPEG on
 * the few browsers that can't encode WebP). Phones upload 4–12 MB photos;
 * this typically brings them to 200–600 KB before they leave the device.
 */
export async function compressImage(
  file: File,
  maxEdge = MAX_EDGE,
): Promise<{ blob: Blob; width: number; height: number; ext: "webp" | "jpg" }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error(`"${file.name}" isn't an image this browser can read. Try a JPG or PNG.`);
  });
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't process images.");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const toBlob = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

  const webp = await toBlob("image/webp", 0.82);
  if (webp && webp.type === "image/webp") return { blob: webp, width, height, ext: "webp" };
  const jpeg = await toBlob("image/jpeg", 0.85);
  if (!jpeg) throw new Error("Couldn't compress the image.");
  return { blob: jpeg, width, height, ext: "jpg" };
}

/** Compress and upload to the media bucket. Returns the stored path. */
export async function uploadImage(file: File, folder: string, maxEdge = MAX_EDGE) {
  const { blob, width, height, ext } = await compressImage(file, maxEdge);
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, blob, {
    contentType: blob.type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw new Error(`Upload failed: ${error.message}`);
  return { path, width, height };
}
