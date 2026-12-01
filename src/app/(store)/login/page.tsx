"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, LoaderCircle, Lock, ArrowRight } from "lucide-react";
import { toast } from "sonner";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="container-x py-24" />}>
      <LoginInner />
    </Suspense>
  );
}

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/account";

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
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not sign in");
      toast.success(`Welcome back, ${data.user.name.split(" ")[0]}!`);
      router.push(data.user.role === "admin" ? "/admin" : next);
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
              <Lock size={20} />
            </div>
            <h1 className="font-display text-2xl font-semibold sm:text-3xl">Welcome back</h1>
            <p className="mt-1.5 text-sm text-muted">Sign in to your Waleed Watches account</p>
          </div>

          {error && (
            <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
              {error}
            </p>
          )}

          <form onSubmit={submit} className="space-y-4">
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
              <span className="field-label">Password</span>
              <span className="relative block">
                <input
                  type={show ? "text" : "password"}
                  required
                  className="input pr-11"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="••••••••"
                  autoComplete="current-password"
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

            <button type="submit" disabled={loading} className="btn-gold w-full py-3.5">
              {loading && <LoaderCircle size={16} className="animate-spin" />}
              Sign in <ArrowRight size={15} />
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-muted">
            New to Waleed Watches?{" "}
            <Link href={`/register${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-gold hover:underline">
              Create an account
            </Link>
          </p>

          <div className="mt-6 rounded-xl bg-elev p-4 text-center text-xs leading-relaxed text-muted">
            <p className="font-semibold text-fg">Demo credentials</p>
            <p className="mt-1 font-mono">Customer: sara.khan@example.com · Customer@123</p>
            <p className="font-mono">Manager: admin@waleedwatches.com · Admin@1234</p>
            <Link href="/admin/login" className="mt-2 inline-block font-semibold text-gold hover:underline">
              Go to manager login →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
