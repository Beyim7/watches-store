"use client";

import { useState } from "react";
import { Eye, EyeOff, LoaderCircle, Shield } from "lucide-react";
import { toast } from "sonner";
import { Field } from "@/components/ui";
import { Reveal } from "@/components/motion";

export default function SecurityPage() {
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.newPassword.length < 8) {
      toast.error("New password must be at least 8 characters");
      return;
    }
    if (form.newPassword !== form.confirm) {
      toast.error("Passwords do not match");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update password");
      toast.success("Password updated successfully");
      setForm({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Reveal>
      <div className="max-w-lg rounded-2xl border border-line bg-card p-6 sm:p-7">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
          <Shield size={18} className="text-gold" /> Change password
        </h2>
        <p className="mt-1 text-sm text-muted">
          Choose a strong password of at least 8 characters. You stay signed in on this device.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <Field label="Current password">
            <span className="relative block">
              <input
                type={show ? "text" : "password"}
                className="input pr-11"
                required
                value={form.currentPassword}
                onChange={(e) => setForm((f) => ({ ...f, currentPassword: e.target.value }))}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-fg"
                aria-label="Toggle password visibility"
              >
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </span>
          </Field>
          <Field label="New password" hint="Minimum 8 characters.">
            <input
              type="password"
              className="input"
              required
              minLength={8}
              value={form.newPassword}
              onChange={(e) => setForm((f) => ({ ...f, newPassword: e.target.value }))}
              autoComplete="new-password"
            />
          </Field>
          <Field label="Confirm new password">
            <input
              type="password"
              className="input"
              required
              value={form.confirm}
              onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))}
              autoComplete="new-password"
            />
          </Field>
          <button type="submit" disabled={saving} className="btn-gold px-7">
            {saving && <LoaderCircle size={15} className="animate-spin" />} Update password
          </button>
        </form>
      </div>
    </Reveal>
  );
}
