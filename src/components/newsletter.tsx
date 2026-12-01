"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { toast } from "sonner";

export function NewsletterForm({ variant = "light" }: { variant?: "light" | "dark" }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      setDone(true);
      toast.success(data.message ?? "You're on the list!");
      setEmail("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <p className="flex items-center gap-2 text-sm font-medium text-gold">
        <Check size={16} /> Welcome aboard — check your inbox soon.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex w-full max-w-md gap-2">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your email address"
        aria-label="Email address"
        className="input flex-1"
        style={
          variant === "dark"
            ? { background: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.18)", color: "#fff" }
            : undefined
        }
      />
      <button
        type="submit"
        disabled={loading}
        className="btn-gold shrink-0 disabled:opacity-60"
        aria-label="Subscribe"
      >
        {loading ? "…" : <ArrowRight size={16} />}
      </button>
    </form>
  );
}
