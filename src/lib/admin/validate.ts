import type { Field, Resource } from "./resources";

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
/** Field checks plus the resource's own cross-field rules (only once the fields themselves are valid). */
export function validateResource(resource: Resource, input: Values): { data: Values; errors: FieldErrors } {
  const result = validateFields(resource.fields, input);
  if (!Object.keys(result.errors).length && resource.check) Object.assign(result.errors, resource.check(result.data));
  return result;
}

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
      const cleaned = blocks
        .map((b) => {
          const v = b as Values;
          const path = String(v?.image_path ?? "").trim();
          return {
            id: String(v?.id ?? crypto.randomUUID()).slice(0, 40),
            heading: String(v?.heading ?? "").trim().slice(0, 200),
            body: String(v?.body ?? "").trim().slice(0, 8000),
            heading_ar: String(v?.heading_ar ?? "").trim().slice(0, 200),
            body_ar: String(v?.body_ar ?? "").trim().slice(0, 8000),
            image_path: path || null,
            image_alt: path ? String(v?.image_alt ?? "").trim().slice(0, 300) : null,
          };
        })
        .filter((b) => b.heading || b.body || b.heading_ar || b.body_ar || b.image_path);
      cleaned.forEach((b, i) => {
        if (b.image_path && (!/^pages\/[a-z0-9/_.-]+$/i.test(b.image_path) || b.image_path.includes(".."))) errors[f.name] = `Upload the photo in section ${i + 1} again.`;
        else if (b.image_path && !b.image_alt) errors[f.name] = `Describe the photo in section ${i + 1}.`;
      });
      data[f.name] = cleaned;
      continue;
    }

    if (f.type === "choices") {
      const allowed = new Set(f.options.map((o) => o.value));
      const picked = [...new Set((Array.isArray(raw) ? raw : []).map(String))].filter((v) => allowed.has(v));
      if (f.required && picked.length === 0) errors[f.name] = `Pick at least one ${f.label.toLowerCase()}.`;
      data[f.name] = picked;
      continue;
    }

    if (f.type === "links") {
      const links = (Array.isArray(raw) ? raw : [])
        .map((l) => ({
          label: String((l as Values)?.label ?? "").trim().slice(0, 60),
          url: String((l as Values)?.url ?? "").trim(),
        }))
        .filter((l) => l.label || l.url);
      links.forEach((l, i) => {
        if (!URL_RE.test(l.url)) errors[`${f.name}.${i}.url`] = "Use a full link starting with https://";
        if (!l.label) errors[`${f.name}.${i}.label`] = "Give the link a name, e.g. Website.";
      });
      if (f.max && links.length > f.max) errors[f.name] = `At most ${f.max} links.`;
      data[f.name] = links;
      continue;
    }

    if (f.type === "gallery") {
      const images = (Array.isArray(raw) ? raw : []).map((img) => {
        const v = img as Values;
        return {
          id: typeof v.id === "string" && UUID_RE.test(v.id) ? v.id : undefined,
          path: String(v.path ?? ""),
          width: Number.isInteger(v.width) ? (v.width as number) : null,
          height: Number.isInteger(v.height) ? (v.height as number) : null,
          alt: String(v.alt ?? "").trim().slice(0, 300),
          caption: String(v.caption ?? "").trim().slice(0, 300),
        };
      });
      images.forEach((img, i) => {
        if (!img.path.startsWith(`${f.folder}/`) || img.path.includes("..") || !/^[a-z0-9/_.-]+$/i.test(img.path)) {
          errors[`${f.name}.${i}.path`] = "Upload this photo again.";
        }
        if (!img.alt) errors[`images.${i}.alt`] = "Describe this photo.";
      });
      data[f.name] = images.slice(0, 100);
      continue;
    }

    if (blank(raw)) {
      if (f.required) errors[f.name] = `${f.label} is required.`;
      data[f.name] = f.type === "number" && f.emptyValue !== undefined ? f.emptyValue : null;
      if (f.type === "image" && f.altField) data[f.altField] = null;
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
        if (!/^[a-z0-9/_.-]+$/i.test(path) || path.includes("..")) errors[f.name] = "Upload the photo again.";
        data[f.name] = path;
        if (f.altField && f.altFrom) {
          data[f.altField] = String(input[f.altFrom] ?? "").trim().slice(0, 300) || "Photo";
        } else if (f.altField) {
          const alt = String(input[f.altField] ?? "").trim();
          if (!alt) errors[f.altField] = "Describe the photo for people using screen readers.";
          data[f.altField] = alt.slice(0, 300);
        }
        break;
      }
    }
  }

  return { data, errors };
}
