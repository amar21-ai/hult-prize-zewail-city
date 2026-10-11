import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Salted hash of the visitor's IP, so limits work without storing IPs. */
export async function visitorHash(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  const salt = process.env.RATE_LIMIT_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "hult-zc";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/**
 * True when this visitor (or the whole site) has hit the hourly limit for a
 * table that stores ip_hash + created_at.
 */
export async function overLimit(
  db: SupabaseClient,
  table: string,
  ipHash: string,
  limits: { perVisitor: number; global: number },
): Promise<boolean> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const [{ count: mine }, { count: all }] = await Promise.all([
    db.from(table).select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", since),
    db.from(table).select("id", { count: "exact", head: true }).gte("created_at", since),
  ]);
  return (mine ?? 0) >= limits.perVisitor || (all ?? 0) >= limits.global;
}

/** Honeypot filled or form submitted faster than a person could: treat as a bot. */
export function looksLikeBot(formData: FormData, minFillMs = 2500): boolean {
  if (String(formData.get("website") ?? "").trim() !== "") return true;
  const startedAt = Number(formData.get("started_at"));
  return Number.isFinite(startedAt) && Date.now() - startedAt < minFillMs;
}

export function newToken(): { token: string; hash: string } {
  const token = randomBytes(24).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
