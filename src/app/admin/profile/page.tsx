"use client";

import { useEffect, useState } from "react";
import { KeyRound, LoaderCircle, Save, User } from "lucide-react";
import { toast } from "sonner";
import { formatDate, initials } from "@/lib/format";
import { Field } from "@/components/ui";
import { Reveal } from "@/components/motion";

type Profile = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  createdAt: string;
};

export default function AdminProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    fetch("/api/admin/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { profile?: Profile } | null) => {
        if (data?.profile) {
          setProfile(data.profile);
          setName(data.profile.name);
        }
      })
      .catch(() => undefined);
  }, []);

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.next.length < 8) return toast.error("New password must be at least 8 characters");
    if (pw.next !== pw.confirm) return toast.error("Passwords do not match");
    setSavingPw(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: pw.current, newPassword: pw.next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update password");
      toast.success("Password updated");
      setPw({ current: "", next: "", confirm: "" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSavingPw(false);
    }
  };

  if (!profile) {
    return (
      <div className="flex justify-center py-24 text-gold">
        <LoaderCircle size={24} className="animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Account</p>
        <h1 className="mt-1.5 font-display text-2xl font-semibold sm:text-3xl">My profile</h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Reveal className="rounded-2xl border border-line bg-card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <User size={17} className="text-gold" /> Profile details
            </h2>
            <form onSubmit={saveName} className="mt-5 max-w-lg space-y-4">
              <Field label="Display name">
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
              </Field>
              <Field label="Email (sign-in)" hint="Contact support to change the sign-in email.">
                <input className="input opacity-70" value={profile.email} disabled readOnly />
              </Field>
              <button type="submit" disabled={savingProfile} className="btn-gold px-6 py-2.5">
                {savingProfile ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />}
                Save
              </button>
            </form>
          </Reveal>

          <Reveal className="rounded-2xl border border-line bg-card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <KeyRound size={17} className="text-gold" /> Change password
            </h2>
            <form onSubmit={savePassword} className="mt-5 max-w-lg space-y-4">
              <Field label="Current password">
                <input
                  type="password"
                  className="input"
                  required
                  value={pw.current}
                  onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))}
                  autoComplete="current-password"
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="New password">
                  <input
                    type="password"
                    className="input"
                    required
                    minLength={8}
                    value={pw.next}
                    onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))}
                    autoComplete="new-password"
                  />
                </Field>
                <Field label="Confirm new password">
                  <input
                    type="password"
                    className="input"
                    required
                    value={pw.confirm}
                    onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))}
                    autoComplete="new-password"
                  />
                </Field>
              </div>
              <button type="submit" disabled={savingPw} className="btn-dark px-6 py-2.5">
                {savingPw && <LoaderCircle size={15} className="animate-spin" />} Update password
              </button>
            </form>
          </Reveal>
        </div>

        <Reveal className="h-fit rounded-2xl border border-line bg-card p-6 text-center">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gold text-2xl font-bold text-white">
            {initials(profile.name)}
          </span>
          <p className="mt-4 font-display text-xl font-semibold">{profile.name}</p>
          <p className="text-sm text-muted">{profile.email}</p>
          <p className="mt-3 text-xs text-muted">Manager since {formatDate(profile.createdAt)}</p>
          <div className="mt-5 rounded-xl bg-gold-soft px-4 py-3 text-left text-xs leading-relaxed text-gold-dark dark:text-gold">
            <strong className="block font-bold">Security tip</strong>
            Use a password unique to this dashboard and sign out when you finish a session on a
            shared machine.
          </div>
        </Reveal>
      </div>
    </div>
  );
}
