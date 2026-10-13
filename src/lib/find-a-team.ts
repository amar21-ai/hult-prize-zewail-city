import type { ContactMethod } from "@/lib/types";

const EMAIL_RE = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;
const PHONE_RE = /(\+?\d[\s-]?){7,}/;

/** Interests as a clean, de-duplicated list (max 8, each up to 30 chars). */
export function parseInterests(raw: string): string[] {
  const seen = new Set<string>();
  return raw
    .split(/[,،\n]/)
    // "AI, design, and marketing": drop the joining word, so the last tag is "marketing".
    .map((s) => s.trim().replace(/\s+/g, " ").replace(/^(and|&|و)\s+/i, "").slice(0, 30))
    .filter((s) => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()))
    .slice(0, 8);
}

/**
 * Normalize a public contact handle. Returns null with an error key when the
 * value isn't a public profile (emails and phone numbers are always refused).
 */
export function normalizeContact(method: ContactMethod, raw: string): { value: string | null; error?: "contactValue" | "noEmailOrPhone" } {
  if (method === "relay") return { value: null };
  const v = raw.trim();
  if (!v) return { value: null, error: "contactValue" };
  if (EMAIL_RE.test(v) || PHONE_RE.test(v)) return { value: null, error: "noEmailOrPhone" };

  if (method === "instagram") {
    const handle = v
      .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
      .replace(/^@/, "")
      .replace(/[/?#].*$/, "");
    return /^[a-z0-9._]{1,30}$/i.test(handle) ? { value: handle } : { value: null, error: "contactValue" };
  }

  const url = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(url);
    if (!/(^|\.)linkedin\.com$/i.test(u.hostname)) return { value: null, error: "contactValue" };
    return { value: `https://www.linkedin.com${u.pathname.replace(/\/+$/, "")}` };
  } catch {
    return { value: null, error: "contactValue" };
  }
}

export function contactHref(method: ContactMethod, value: string | null): string | null {
  if (!value) return null;
  if (method === "instagram") return `https://www.instagram.com/${encodeURIComponent(value)}/`;
  if (method === "linkedin") return value;
  return null;
}
