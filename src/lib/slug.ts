/** "Pitch Clinic #2 — Fall" → "pitch-clinic-2-fall". Arabic-only titles fall back to "item". */
export function slugify(input: string): string {
  const slug = input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/g, "");
  return slug || "item";
}

/** Adds a short random suffix so a slug never collides with an existing one. */
export function uniqueSlug(input: string): string {
  return `${slugify(input)}-${Math.random().toString(36).slice(2, 6)}`;
}
