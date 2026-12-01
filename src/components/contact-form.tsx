"use client";

import { useState } from "react";
import { LoaderCircle, Send, Check } from "lucide-react";
import { toast } from "sonner";
import { Field } from "@/components/ui";

export function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send message");
      toast.success("Message sent!");
      setSent(true);
      setForm({ name: "", email: "", phone: "", subject: "", message: "" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-card px-6 py-20 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gold text-white">
          <Check size={26} />
        </span>
        <h2 className="mt-5 font-display text-2xl font-semibold">Message received</h2>
        <p className="mt-2 max-w-sm text-sm text-muted">
          Our concierge will get back to you within one business day. For urgent matters, call or
          WhatsApp us directly.
        </p>
        <button onClick={() => setSent(false)} className="btn-ghost mt-6">
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-card p-6 sm:p-8">
      <h2 className="font-display text-xl font-semibold">Send a message</h2>
      <p className="mt-1 text-sm text-muted">All fields marked with * are required.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Field label="Full name *">
          <input className="input" required minLength={2} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Your name" />
        </Field>
        <Field label="Email *">
          <input className="input" type="email" required value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" />
        </Field>
        <Field label="Phone (optional)">
          <input className="input" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+1 (555) 000-1234" />
        </Field>
        <Field label="Subject *">
          <input className="input" required minLength={2} maxLength={140} value={form.subject} onChange={(e) => set("subject", e.target.value)} placeholder="How can we help?" />
        </Field>
        <Field label="Message *" className="sm:col-span-2">
          <textarea
            className="input resize-none"
            rows={5}
            required
            minLength={10}
            maxLength={4000}
            value={form.message}
            onChange={(e) => set("message", e.target.value)}
            placeholder="Tell us a little more…"
          />
        </Field>
      </div>

      <button type="submit" disabled={sending} className="btn-gold mt-5 px-8">
        {sending ? <LoaderCircle size={15} className="animate-spin" /> : <Send size={15} />}
        Send message
      </button>
    </form>
  );
}
