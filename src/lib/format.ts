// Dates are shown in Cairo time regardless of where the page was rendered.
const TZ = "Africa/Cairo";

export function formatDate(value: string | null | undefined, opts: Intl.DateTimeFormatOptions = {}) {
  if (!value) return null;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TZ,
    ...opts,
  }).format(new Date(value));
}

export function formatDateTime(value: string | null | undefined) {
  return formatDate(value, { hour: "numeric", minute: "2-digit", hour12: true });
}

export function formatShortDate(value: string | null | undefined) {
  return formatDate(value, { day: "numeric", month: "short", year: undefined });
}

export function formatNumber(n: number) {
  return new Intl.NumberFormat("en-US").format(n);
}

/** "2026-10-14T16:00:00Z" → value for <input type="datetime-local"> in Cairo time. */
export function toCairoLocalInput(value: string | null | undefined) {
  if (!value) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(value));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour") === "24" ? "00" : get("hour")}:${get("minute")}`;
}

/** Inverse of toCairoLocalInput: treat the entered wall-clock time as Cairo time. */
export function fromCairoLocalInput(local: string | null | undefined): string | null {
  if (!local) return null;
  const asUtc = new Date(`${local}:00Z`);
  if (Number.isNaN(asUtc.getTime())) return null;
  // Find Cairo's offset at that instant (handles DST) and shift.
  const cairo = new Date(asUtc.toLocaleString("en-US", { timeZone: TZ }));
  const utc = new Date(asUtc.toLocaleString("en-US", { timeZone: "UTC" }));
  return new Date(asUtc.getTime() - (cairo.getTime() - utc.getTime())).toISOString();
}
