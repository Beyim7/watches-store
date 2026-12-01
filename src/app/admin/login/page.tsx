"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle, Lock, ArrowRight, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

export default function AdminLoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, scope: "admin" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not sign in");
      toast.success("Welcome to the manager dashboard");
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink px-4 py-12 dark:bg-black">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/products/p-01.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />
      <div className="absolute inset-0 bg-gradient-to-br from-black/90 via-black/70 to-black/90" />

      <div className="relative w-full max-w-md">
        <div className="mb-7 text-center">
          <Link href="/" className="font-display text-2xl font-semibold tracking-[0.12em] text-white">
            Waleed Watches
            <span className="ml-0.5 inline-block h-1.5 w-1.5 rounded-full bg-gold align-middle" />
          </Link>
          <p className="mt-3 flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-[0.26em] text-gold-light">
            <ShieldCheck size={13} /> Manager access
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-7 shadow-lift backdrop-blur-xl sm:p-9">
          <h1 className="font-display text-xl font-semibold text-white sm:text-2xl">
            Sign in to the dashboard
          </h1>
          <p className="mt-1.5 text-sm text-stone-400">
            Restricted area — all activity is logged.
          </p>

          {error && (
            <p className="mt-5 rounded-xl border border-red-500/40 bg-red-500/15 px-4 py-3 text-sm font-medium text-red-300">
              {error}
            </p>
          )}

          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-400">
                Manager email
              </span>
              <input
                type="email"
                required
                className="w-full rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white outline-none transition placeholder:text-stone-500 focus:border-gold focus:ring-2 focus:ring-gold/30"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="admin@waleedwatches.com"
                autoComplete="username"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-400">
                Password
              </span>
              <span className="relative block">
                <input
                  type={show ? "text" : "password"}
                  required
                  className="w-full rounded-xl border border-white/15 bg-white/10 px-4 py-3 pr-11 text-sm text-white outline-none transition placeholder:text-stone-500 focus:border-gold focus:ring-2 focus:ring-gold/30"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-white"
                  aria-label={show ? "Hide password" : "Show password"}
                >
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="btn-gold w-full py-3.5"
            >
              {loading ? <LoaderCircle size={16} className="animate-spin" /> : <Lock size={15} />}
              Enter dashboard <ArrowRight size={15} />
            </button>
          </form>

          <p className="mt-5 rounded-xl bg-white/5 px-4 py-3 text-center font-mono text-xs text-stone-400">
            demo: admin@waleedwatches.com · Admin@1234
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-stone-500">
          <Link href="/" className="transition hover:text-gold-light">
            ← Back to customer store
          </Link>
        </p>
      </div>
    </div>
  );
}
