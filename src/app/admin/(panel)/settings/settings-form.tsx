"use client";

import { useState, useTransition } from "react";
import { FieldShell, inputClass, Panel } from "@/components/admin/form-controls";
import type { ActionResult } from "@/lib/admin/errors";
import { SOCIAL_LABELS, SOCIAL_NETWORKS } from "@/lib/social";
import { saveSettings } from "./actions";

type Values = {
  hero_title: string;
  hero_subtitle: string;
  footer_text: string;
  contact_email: string;
  social: Record<string, string>;
};

export function SettingsForm({ initial }: { initial: Values }) {
  const [v, setV] = useState(initial);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  const errors = result && !result.ok ? result.fieldErrors ?? {} : {};

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => setResult(await saveSettings(v)));
      }}
    >
      <Panel title="Home page">
        <FieldShell id="hero_title" label="Hero title" help="The big line at the top of the home page. Leave empty to show the club name." error={errors.hero_title}>
          <input id="hero_title" value={v.hero_title} onChange={(e) => setV({ ...v, hero_title: e.target.value })} className={inputClass} />
        </FieldShell>
        <FieldShell id="hero_subtitle" label="Hero text" help="One or two sentences under the title." error={errors.hero_subtitle}>
          <textarea id="hero_subtitle" rows={3} value={v.hero_subtitle} onChange={(e) => setV({ ...v, hero_subtitle: e.target.value })} className={inputClass} />
        </FieldShell>
      </Panel>
      <Panel title="Footer and contact">
        <FieldShell id="footer_text" label="Footer text" error={errors.footer_text}>
          <textarea id="footer_text" rows={2} value={v.footer_text} onChange={(e) => setV({ ...v, footer_text: e.target.value })} className={inputClass} />
        </FieldShell>
        <FieldShell id="contact_email" label="Public contact email" help="Shown in the footer. Use a club address, not a personal one." error={errors.contact_email}>
          <input id="contact_email" type="email" value={v.contact_email} onChange={(e) => setV({ ...v, contact_email: e.target.value })} className={inputClass} />
        </FieldShell>
      </Panel>
      <Panel title="Social links">
        <div className="grid gap-5 sm:grid-cols-2">
          {SOCIAL_NETWORKS.map((n) => (
            <FieldShell key={n} id={`social-${n}`} label={SOCIAL_LABELS[n]} error={errors[`social.${n}`]}>
              <input
                id={`social-${n}`}
                type="url"
                inputMode="url"
                placeholder="https://"
                value={v.social[n] ?? ""}
                onChange={(e) => setV({ ...v, social: { ...v.social, [n]: e.target.value } })}
                className={inputClass}
              />
            </FieldShell>
          ))}
        </div>
      </Panel>
      <div className="flex flex-wrap items-center gap-4">
        <button className="btn bg-magenta text-white" disabled={pending}>
          {pending ? "Saving…" : "Save settings"}
        </button>
        <p role="status" aria-live="polite" className="text-sm font-semibold">
          {result && (result.ok ? <span className="text-indigo">{result.message}</span> : <span className="text-magenta">{result.error}</span>)}
        </p>
      </div>
    </form>
  );
}
