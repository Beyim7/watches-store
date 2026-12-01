"use client";

import { useEffect, useState } from "react";
import { Banknote, LoaderCircle, Save, Settings2, Store, Truck } from "lucide-react";
import { toast } from "sonner";
import { Field, Toggle } from "@/components/ui";
import { Reveal } from "@/components/motion";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Record<string, string> | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { settings?: Record<string, string> } | null) => {
        if (data?.settings) setSettings(data.settings);
      })
      .catch(() => undefined);
  }, []);

  const set = (k: string, v: string) => setSettings((s) => ({ ...(s ?? {}), [k]: v }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      toast.success("Settings saved — changes are live immediately");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return (
      <div className="flex justify-center py-24 text-gold">
        <LoaderCircle size={24} className="animate-spin" />
      </div>
    );
  }

  const sections = settings.homepage_sections
    ? (JSON.parse(settings.homepage_sections) as Record<string, boolean>)
    : {};

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Configuration</p>
          <h1 className="mt-1.5 font-display text-2xl font-semibold sm:text-3xl">Store settings</h1>
        </div>
        <button type="submit" disabled={saving} className="btn-gold px-6 py-3 text-xs">
          {saving ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />}
          Save all settings
        </button>
      </div>

      {/* Store */}
      <Reveal className="rounded-2xl border border-line bg-card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <Store size={17} className="text-gold" /> Store information
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Store name">
            <input className="input" value={settings.store_name ?? ""} onChange={(e) => set("store_name", e.target.value)} />
          </Field>
          <Field label="Tagline">
            <input className="input" value={settings.store_tagline ?? ""} onChange={(e) => set("store_tagline", e.target.value)} />
          </Field>
          <Field label="Contact email">
            <input className="input" type="email" value={settings.store_email ?? ""} onChange={(e) => set("store_email", e.target.value)} />
          </Field>
          <Field label="Contact phone">
            <input className="input" value={settings.store_phone ?? ""} onChange={(e) => set("store_phone", e.target.value)} />
          </Field>
          <Field label="WhatsApp number" hint="Digits only, with country code. Empty hides the button.">
            <input className="input font-mono" value={settings.store_whatsapp ?? ""} onChange={(e) => set("store_whatsapp", e.target.value)} placeholder="15551234567" />
          </Field>
          <Field label="Announcement bar">
            <input className="input" value={settings.announcement ?? ""} onChange={(e) => set("announcement", e.target.value)} />
          </Field>
          <Field label="Boutique address" className="sm:col-span-2">
            <input className="input" value={settings.store_address ?? ""} onChange={(e) => set("store_address", e.target.value)} />
          </Field>
          <Field label="Instagram URL">
            <input className="input" value={settings.social_instagram ?? ""} onChange={(e) => set("social_instagram", e.target.value)} />
          </Field>
          <Field label="Facebook URL">
            <input className="input" value={settings.social_facebook ?? ""} onChange={(e) => set("social_facebook", e.target.value)} />
          </Field>
          <Field label="X / Twitter URL" className="sm:col-span-2">
            <input className="input" value={settings.social_twitter ?? ""} onChange={(e) => set("social_twitter", e.target.value)} />
          </Field>
        </div>
      </Reveal>

      {/* Shipping & tax */}
      <Reveal className="rounded-2xl border border-line bg-card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <Truck size={17} className="text-gold" /> Shipping &amp; tax
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <Field label="Flat shipping (USD)">
            <input
              className="input"
              type="number"
              min={0}
              step="0.01"
              value={String(Number(settings.shipping_flat_cents ?? 1500) / 100)}
              onChange={(e) => set("shipping_flat_cents", String(Math.round(Number(e.target.value) * 100)))}
            />
          </Field>
          <Field label="Free shipping over (USD)">
            <input
              className="input"
              type="number"
              min={0}
              step="0.01"
              value={String(Number(settings.free_shipping_threshold_cents ?? 50000) / 100)}
              onChange={(e) => set("free_shipping_threshold_cents", String(Math.round(Number(e.target.value) * 100)))}
            />
          </Field>
          <Field label="Tax rate (%)">
            <input
              className="input"
              type="number"
              min={0}
              max={100}
              step="0.01"
              value={settings.tax_rate_percent ?? "5"}
              onChange={(e) => set("tax_rate_percent", e.target.value)}
            />
          </Field>
          <Field label="Low-stock threshold" hint="Default for new products & alerts.">
            <input
              className="input"
              type="number"
              min={0}
              value={settings.low_stock_threshold ?? "5"}
              onChange={(e) => set("low_stock_threshold", e.target.value)}
            />
          </Field>
        </div>
      </Reveal>

      {/* Payments */}
      <Reveal className="rounded-2xl border border-line bg-card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <Banknote size={17} className="text-gold" /> Payment methods
        </h2>
        <div className="mt-5 space-y-3">
          <label className="flex items-center gap-3.5 rounded-xl border border-line px-4 py-3.5">
            <Toggle checked={settings.cod_enabled !== "0"} onChange={(v) => set("cod_enabled", v ? "1" : "0")} label="Cash on delivery" />
            <span>
              <span className="block text-sm font-semibold">Cash on delivery</span>
              <span className="block text-xs text-muted">Customers pay the courier on arrival.</span>
            </span>
          </label>
          <label className="flex items-center gap-3.5 rounded-xl border border-line px-4 py-3.5">
            <Toggle checked={settings.bank_enabled !== "0"} onChange={(v) => set("bank_enabled", v ? "1" : "0")} label="Bank transfer" />
            <span>
              <span className="block text-sm font-semibold">Bank transfer</span>
              <span className="block text-xs text-muted">Shown on checkout with the details below.</span>
            </span>
          </label>
          <Field label="Bank transfer details" hint="Displayed to customers at checkout and on the success page.">
            <textarea
              className="input resize-none font-mono text-xs"
              rows={5}
              value={settings.bank_details ?? ""}
              onChange={(e) => set("bank_details", e.target.value)}
            />
          </Field>
        </div>
      </Reveal>

      {/* Homepage sections */}
      <Reveal className="rounded-2xl border border-line bg-card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <Settings2 size={17} className="text-gold" /> Homepage sections
        </h2>
        <p className="mt-1 text-sm text-muted">Toggle homepage blocks without touching code.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { key: "whyUs", label: "Why choose us" },
            { key: "offers", label: "Exclusive offers" },
            { key: "testimonials", label: "Testimonials" },
            { key: "newsletter", label: "Newsletter band" },
          ].map((s) => {
            const on = sections[s.key] !== false;
            return (
              <label key={s.key} className="flex items-center gap-3 rounded-xl border border-line px-4 py-3.5">
                <Toggle
                  checked={on}
                  onChange={(v) => {
                    const next = { ...sections, [s.key]: v };
                    set("homepage_sections", JSON.stringify(next));
                  }}
                  label={s.label}
                />
                <span className="text-sm font-semibold">{s.label}</span>
              </label>
            );
          })}
        </div>
      </Reveal>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="btn-gold px-7 py-3.5">
          {saving ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />}
          Save all settings
        </button>
      </div>
    </form>
  );
}
