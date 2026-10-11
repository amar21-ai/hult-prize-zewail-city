import type { ComponentProps, ReactNode } from "react";

// Calm admin form primitives: big labels, helper text, inline errors.

export const inputClass =
  "block w-full min-h-11 rounded-lg border-2 border-ink/80 bg-white px-3 py-2 text-base text-ink placeholder:text-ink/45 aria-[invalid=true]:border-magenta";

export function FieldShell({
  id,
  label,
  help,
  error,
  required,
  children,
}: {
  id: string;
  label: string;
  help?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
        {required ? (
          <span className="ms-1 text-magenta" aria-hidden="true">
            *
          </span>
        ) : (
          <>
            {" "}
            <span className="ms-1 text-sm font-normal text-ink/70">(optional)</span>
          </>
        )}
      </label>
      {help && (
        <p id={`${id}-help`} className="mb-2 text-sm text-ink/70">
          {help}
        </p>
      )}
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-semibold text-magenta">
          {error}
        </p>
      )}
    </div>
  );
}

export function describedBy(id: string, help?: string, error?: string) {
  return [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
}

export function Panel({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border-2 border-ink bg-white p-5 sm:p-6 ${className}`}>
      {title && <h2 className="mb-4 text-xl font-extrabold text-indigo">{title}</h2>}
      <div className="space-y-5">{children}</div>
    </section>
  );
}

export function StatusPill({ status, deleted }: { status?: string | null; deleted?: boolean }) {
  if (deleted) return <span className="rounded-md bg-ink px-2 py-0.5 text-xs font-bold uppercase text-white">In trash</span>;
  if (!status) return null;
  return status === "published" ? (
    <span className="rounded-md bg-indigo px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-white">Published</span>
  ) : (
    <span className="rounded-md border-2 border-dashed border-ink/60 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-ink/80">
      Draft
    </span>
  );
}

export function PageHeader({
  title,
  intro,
  actions,
}: {
  title: string;
  intro?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-extrabold text-indigo sm:text-4xl">{title}</h1>
        {intro && <p className="mt-2 max-w-2xl text-ink/75">{intro}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

export function Notice({ tone = "info", children, ...props }: { tone?: "info" | "warn" } & ComponentProps<"div">) {
  return (
    <div
      role={tone === "warn" ? "alert" : "status"}
      className={`rounded-xl border-2 p-4 font-semibold ${tone === "warn" ? "border-magenta bg-white" : "border-indigo bg-white"}`}
      {...props}
    >
      {children}
    </div>
  );
}
