"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, Save, User } from "lucide-react";
import { toast } from "sonner";
import { Field } from "@/components/ui";
import { Reveal } from "@/components/motion";

type Profile = { id: number; name: string; email: string; phone: string | null; created_at: string };

export default function AccountProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState({ name: "", phone: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/account/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { user?: Profile } | null) => {
        if (data?.user) {
          setProfile(data.user);
          setForm({ name: data.user.name, phone: data.user.phone ?? "" });
        }
      })
      .catch(() => undefined);
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  if (!profile) {
    return (
      <div className="flex justify-center py-20 text-gold">
        <LoaderCircle size={22} className="animate-spin" />
      </div>
    );
  }

  return (
    <Reveal>
      <div className="rounded-2xl border border-line bg-card p-6 sm:p-7">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
          <User size={18} className="text-gold" /> Profile details
        </h2>
        <p className="mt-1 text-sm text-muted">Update how we address you and how we reach you.</p>

        <form onSubmit={save} className="mt-6 grid max-w-lg gap-4">
          <Field label="Full name">
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
              minLength={2}
            />
          </Field>
          <Field label="Email address" hint="Your sign-in email. Contact support to change it.">
            <input className="input opacity-70" value={profile.email} disabled readOnly />
          </Field>
          <Field label="Phone number">
            <input
              className="input"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              placeholder="+1 (555) 000-1234"
            />
          </Field>
          <button type="submit" disabled={saving} className="btn-gold w-fit px-7">
            {saving ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />}
            Save changes
          </button>
        </form>
      </div>
    </Reveal>
  );
}
