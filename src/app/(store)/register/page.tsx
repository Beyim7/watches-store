"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, LoaderCircle, UserPlus, ArrowRight, Check } from "lucide-react";
import { toast } from "sonner";

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="container-x py-24" />}>
      <RegisterInner />
    </Suspense>
  );
}

function RegisterInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/account";

  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create account");
      toast.success("Welcome to Waleed Watches — your account is ready.");
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-x flex min-h-[70vh] items-center justify-center py-16">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-line bg-card p-7 shadow-card sm:p-9">
          <div className="mb-7 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gold-soft text-gold dark:bg-gold/10">
              <UserPlus size={20} />
            </div>
            <h1 className="font-display text-2xl font-semibold sm:text-3xl">Create your account</h1>
            <p className="mt-1.5 text-sm text-muted">Join the Waleed Watches circle in under a minute</p>
          </div>

          {error && (
            <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
              {error}
            </p>
          )}

          <form onSubmit={submit} className="space-y-4">
            <label className="block">
              <span className="field-label">Full name</span>
              <input
                required
                className="input"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Sara Khan"
                autoComplete="name"
                minLength={2}
              />
            </label>
            <label className="block">
              <span className="field-label">Email address</span>
              <input
                type="email"
                required
                className="input"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </label>
            <label className="block">
              <span className="field-label">Phone (optional)</span>
              <input
                className="input"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="+92 300 1234567"
                autoComplete="tel"
              />
            </label>
            <label className="block">
              <span className="field-label">Password</span>
              <span className="relative block">
                <input
                  type={show ? "text" : "password"}
                  required
                  minLength={8}
                  className="input pr-11"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted transition hover:text-fg"
                  aria-label={show ? "Hide password" : "Show password"}
                >
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </span>
            </label>

            <ul className="grid grid-cols-2 gap-1.5 text-[11px] text-muted">
              <li className="flex items-center gap-1.5"><Check size={12} className="text-gold" /> Track orders</li>
              <li className="flex items-center gap-1.5"><Check size={12} className="text-gold" /> Wishlist sync</li>
              <li className="flex items-center gap-1.5"><Check size={12} className="text-gold" /> Faster checkout</li>
              <li className="flex items-center gap-1.5"><Check size={12} className="text-gold" /> Member offers</li>
            </ul>

            <button type="submit" disabled={loading} className="btn-gold w-full py-3.5">
              {loading && <LoaderCircle size={16} className="animate-spin" />}
              Create account <ArrowRight size={15} />
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-muted">
            Already have an account?{" "}
            <Link href={`/login${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-gold hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
