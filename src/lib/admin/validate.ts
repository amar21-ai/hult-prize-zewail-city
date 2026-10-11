import type { Field } from "./resources";

export type Values = Record<string, unknown>;
export type FieldErrors = Record<string, string>;

const URL_RE = /^https?:\/\/[^\s.]+\.[^\s]{2,}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const blank = (v: unknown) => v === undefined || v === null || (typeof v === "string" && v.trim() === "");

/**
 * Validates and normalizes form values against field definitions. Runs in the
 * browser for inline errors and again on the server, which is the one that counts.
 * Unknown keys are dropped, so clients can't write columns that aren't in the config.
 */
export function validateFields(fields: Field[], input: Values): { data: Values; errors: FieldErrors } {
  const data: Values = {};
  const errors: FieldErrors = {};

  for (const f of fields) {
    const raw = input[f.name];

    if (f.type === "checkbox") {
      data[f.name] = raw === true || raw === "on" || raw === "true";
      continue;
    }

    if (f.type === "blocks") {
      const blocks = Array.isArray(raw) ? raw : [];
      data[f.name] = blocks
        .map((b) => ({
          id: String((b as Values)?.id ?? crypto.randomUUID()).slice(0, 40),
          heading: String((b as Values)?.heading ?? "").trim().slice(0, 200),
          body: String((b as Values)?.body ?? "").trim().slice(0, 8000),
        }))
        .filter((b) => b.heading || b.body);
      continue;
    }

    if (blank(raw)) {
      if (f.required) errors[f.name] = `${f.label} is required.`;
      data[f.name] = null;
      if (f.type === "image") data[f.altField] = null;
      continue;
    }

    const value = typeof raw === "string" ? raw.trim() : raw;

    switch (f.type) {
      case "text":
      case "textarea":
      case "markdown": {
        const s = String(value);
        if (f.max && s.length > f.max) errors[f.name] = `Keep it under ${f.max} characters (now ${s.length}).`;
        data[f.name] = s;
        break;
      }
      case "url": {
        const s = String(value);
        if (!URL_RE.test(s)) errors[f.name] = "Enter a full link starting with https://";
        data[f.name] = s;
        break;
      }
      case "email": {
        const s = String(value);
        if (!EMAIL_RE.test(s)) errors[f.name] = "Enter a valid email address.";
        data[f.name] = s;
        break;
      }
      case "number": {
        const n = Number(value);
        if (!Number.isInteger(n)) errors[f.name] = "Enter a whole number.";
        else if (f.min !== undefined && n < f.min) errors[f.name] = `Must be at least ${f.min}.`;
        else if (f.max !== undefined && n > f.max) errors[f.name] = `Must be at most ${f.max}.`;
        data[f.name] = Number.isFinite(n) ? n : null;
        break;
      }
      case "date": {
        const s = String(value);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) errors[f.name] = "Pick a date.";
        data[f.name] = s;
        break;
      }
      case "select": {
        const s = String(value);
        if (!f.options.some((o) => o.value === s)) errors[f.name] = "Pick one of the options.";
        data[f.name] = s;
        break;
      }
      case "relation": {
        const s = String(value);
        if (!UUID_RE.test(s)) errors[f.name] = "Pick one of the options.";
        data[f.name] = s;
        break;
      }
      case "image": {
        const path = String(value);
        const alt = String(input[f.altField] ?? "").trim();
        if (!/^[a-z0-9/_.-]+$/i.test(path) || path.includes("..")) errors[f.name] = "Upload the photo again.";
        if (!alt) errors[f.altField] = "Describe the photo for people using screen readers.";
        data[f.name] = path;
        data[f.altField] = alt.slice(0, 300);
        break;
      }
    }
  }

  return { data, errors };
}
