"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveResource, type SaveIntent } from "@/lib/admin/actions";
import { getResource, type Field, type Option } from "@/lib/admin/resources";
import { validateResource, type FieldErrors, type Values } from "@/lib/admin/validate";
import type { PageBlock } from "@/lib/types";
import { BlocksEditor } from "./blocks-editor";
import { describedBy, FieldShell, inputClass, Panel } from "./form-controls";
import { GalleryUploader, type GalleryItem } from "./gallery-uploader";
import { LinksEditor, type LinkItem } from "./links-editor";
import { ImageField } from "./image-field";
import { SaveBar } from "./save-bar";

export function ResourceForm({
  resourceKey,
  id,
  initial,
  relationOptions,
  previewHref,
  justCreated = false,
}: {
  resourceKey: string;
  id: string | null;
  initial: Values;
  relationOptions: Record<string, Option[]>;
  previewHref?: string | null;
  justCreated?: boolean;
}) {
  const resource = getResource(resourceKey)!;
  const router = useRouter();
  const [values, setValues] = useState<Values>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, setPending] = useState<SaveIntent | null>(null);
  const [message, setMessage] = useState<string | null>(justCreated ? "Saved." : null);
  const [formError, setFormError] = useState<string | null>(null);
  const status = (values.status as "draft" | "published" | undefined) ?? null;

  const set = (name: string, value: unknown) => {
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors(({ [name]: _, ...rest }) => rest);
  };

  async function save(intent: SaveIntent) {
    setMessage(null);
    setFormError(null);
    const check = validateResource(resource, values);
    if (Object.keys(check.errors).length) {
      setErrors(check.errors);
      setFormError("Some fields need attention.");
      const first = Object.keys(check.errors)[0];
      document.getElementById(`f-${first}`)?.focus();
      return;
    }
    setPending(intent);
    const result = await saveResource(resourceKey, id, values, intent);
    setPending(null);
    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      setFormError(result.error);
      return;
    }
    const nextStatus = intent === "publish" ? "published" : intent === "draft" ? "draft" : status;
    setValues((v) => ({ ...v, status: nextStatus }));
    setMessage(intent === "publish" ? "Published. It's live on the site." : "Saved.");
    if (!id && result.id) router.replace(`/admin/${resourceKey}/${result.id}?created=1`);
    else router.refresh();
  }

  const addAnother = new URLSearchParams();
  for (const f of resource.fields) {
    if (f.type === "relation" && typeof values[f.name] === "string" && values[f.name]) addAnother.set(f.name, values[f.name] as string);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(resource.hasStatus ? (status === "published" ? "publish" : "draft") : "save");
      }}
      noValidate
    >
      <Panel>
        {resource.fields.map((field) => (
          <FieldInput
            key={field.name}
            field={field}
            values={values}
            errors={errors}
            set={set}
            options={field.type === "relation" ? relationOptions[field.source] ?? [] : []}
          />
        ))}
      </Panel>
      <SaveBar
        status={status}
        hasStatus={resource.hasStatus}
        pending={pending}
        onSave={save}
        previewHref={previewHref}
        message={message}
        error={formError}
        addAnother={message ? { href: `/admin/${resourceKey}/new?${addAnother}`, label: `Add another ${resource.singular.toLowerCase()}` } : null}
      />
    </form>
  );
}

function FieldInput({
  field,
  values,
  errors,
  set,
  options,
}: {
  field: Field;
  values: Values;
  errors: FieldErrors;
  set: (name: string, value: unknown) => void;
  options: Option[];
}) {
  const id = `f-${field.name}`;
  const error = errors[field.name];
  const value = values[field.name];
  const common = {
    id,
    "aria-invalid": Boolean(error),
    "aria-describedby": describedBy(id, field.help, error),
    required: field.required,
    ...(field.rtl && { dir: "rtl" as const, lang: "ar" }),
  };

  if (field.type === "checkbox") {
    return (
      <label className="flex min-h-11 items-start gap-3">
        <input
          id={id}
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => set(field.name, e.target.checked)}
          className="mt-1 size-5 accent-magenta"
        />
        <span>
          <span className="font-semibold">{field.label}</span>
          {field.help && <span className="block text-sm text-ink/70">{field.help}</span>}
        </span>
      </label>
    );
  }

  if (field.type === "image") {
    return (
      <FieldShell id={id} label={field.label} error={error} required={field.required}>
        <ImageField
          id={id}
          folder={field.folder}
          path={(value as string) ?? null}
          alt={field.altField ? ((values[field.altField] as string) ?? "") : ""}
          altError={field.altField ? errors[field.altField] : undefined}
          withAlt={Boolean(field.altField) && !field.altFrom}
          maxEdge={field.maxEdge}
          crop={field.crop}
          help={field.help}
          onChange={({ path, alt }) => {
            set(field.name, path);
            if (field.altField && !field.altFrom) set(field.altField, alt);
          }}
        />
      </FieldShell>
    );
  }

  if (field.type === "choices") {
    const picked = Array.isArray(value) ? (value as string[]) : [];
    return (
      <fieldset aria-describedby={describedBy(id, field.help, error)}>
        <legend className="mb-1 font-semibold">
          {field.label} <span className="ms-1 text-sm font-normal text-ink/70">{field.required ? "" : "(optional)"}</span>
        </legend>
        {field.help && (
          <p id={`${id}-help`} className="mb-2 text-sm text-ink/70">
            {field.help}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {field.options.map((o) => {
            const on = picked.includes(o.value);
            return (
              <label key={o.value} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 px-4 font-semibold ${on ? "border-indigo bg-indigo text-white" : "border-ink/30 bg-white"}`}>
                <input
                  type="checkbox"
                  checked={on}
                  onChange={(e) => set(field.name, e.target.checked ? [...picked, o.value] : picked.filter((v) => v !== o.value))}
                  className="size-4 accent-magenta"
                />
                {o.label}
              </label>
            );
          })}
        </div>
        {error && (
          <p id={`${id}-error`} className="mt-1.5 text-sm font-semibold text-magenta">
            {error}
          </p>
        )}
      </fieldset>
    );
  }

  if (field.type === "links") {
    return (
      <FieldShell id={id} label={field.label} help={field.help} error={error}>
        <LinksEditor name={field.name} value={(value as LinkItem[]) ?? []} onChange={(v) => set(field.name, v)} errors={errors} />
      </FieldShell>
    );
  }

  if (field.type === "gallery") {
    return (
      <FieldShell id={id} label={field.label} help={field.help} error={error}>
        <GalleryUploader
          folder={field.folder}
          items={(value as GalleryItem[]) ?? []}
          onChange={(v) => set(field.name, v)}
          coverPath={null}
          onCoverChange={() => {}}
          errors={errors}
          withConsent={false}
          showCover={false}
        />
      </FieldShell>
    );
  }

  if (field.type === "blocks") {
    return (
      <FieldShell id={id} label={field.label} help={field.help} error={error}>
        <BlocksEditor value={(value as PageBlock[]) ?? []} onChange={(v) => set(field.name, v)} />
      </FieldShell>
    );
  }

  let control: React.ReactNode;
  const str = value === null || value === undefined ? "" : String(value);

  switch (field.type) {
    case "textarea":
    case "markdown":
      control = (
        <textarea
          {...common}
          rows={field.rows ?? 4}
          value={str}
          onChange={(e) => set(field.name, e.target.value)}
          className={inputClass}
        />
      );
      break;
    case "number":
      control = (
        <input
          {...common}
          type="number"
          inputMode="numeric"
          min={field.min}
          max={field.max}
          value={str}
          onChange={(e) => set(field.name, e.target.value)}
          className={`${inputClass} max-w-40`}
        />
      );
      break;
    case "date":
      control = (
        <input {...common} type="date" value={str} onChange={(e) => set(field.name, e.target.value)} className={`${inputClass} max-w-60`} />
      );
      break;
    case "select":
    case "relation": {
      const opts = field.type === "select" ? field.options : options;
      control = (
        <select {...common} value={str} onChange={(e) => set(field.name, e.target.value || null)} className={inputClass}>
          <option value="">{field.type === "relation" && field.emptyLabel ? field.emptyLabel : "Choose…"}</option>
          {opts.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
      break;
    }
    default:
      control = (
        <input
          {...common}
          type={field.type === "url" ? "url" : field.type === "email" ? "email" : "text"}
          inputMode={field.type === "url" ? "url" : field.type === "email" ? "email" : undefined}
          placeholder={"placeholder" in field ? field.placeholder : field.type === "url" ? "https://" : undefined}
          value={str}
          onChange={(e) => set(field.name, e.target.value)}
          className={inputClass}
        />
      );
  }

  return (
    <FieldShell id={id} label={field.label} help={field.help} error={error} required={field.required}>
      {control}
    </FieldShell>
  );
}
