"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Banknote, LoaderCircle, ShieldCheck, Truck, Tag, Check } from "lucide-react";
import { toast } from "sonner";
import { formatPrice } from "@/lib/format";
import { useCart } from "@/components/cart";
import { Field, EmptyState, Badge } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { cn } from "@/lib/utils";

type Prefill = {
  name: string;
  email: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  postalCode: string;
  country: string;
} | null;

const COUNTRIES = [
  "Pakistan",
  "United States",
  "United Kingdom",
  "United Arab Emirates",
  "Canada",
  "Australia",
  "Germany",
  "France",
  "Spain",
  "Saudi Arabia",
  "Singapore",
  "Japan",
];

export function CheckoutClient({
  prefill,
  payment,
  shipping,
  signedIn,
}: {
  prefill: Prefill;
  payment: { cod: boolean; bank: boolean; bankDetails: string };
  shipping: { flatCents: number; freeOverCents: number; taxRatePercent: number };
  signedIn: boolean;
}) {
  const router = useRouter();
  const { items, subtotal, coupon, removeCoupon, clear } = useCart();

  const tokenRef = useRef<string>(
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `tok-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const [form, setForm] = useState({
    name: prefill?.name ?? "",
    email: prefill?.email ?? "",
    phone: prefill?.phone ?? "",
    line1: prefill?.line1 ?? "",
    line2: prefill?.line2 ?? "",
    city: prefill?.city ?? "",
    postalCode: prefill?.postalCode ?? "",
    country: prefill?.country ?? "Pakistan",
    paymentMethod: payment.cod ? "cod" : "bank_transfer",
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const discount = coupon?.discountCents ?? 0;
  const afterDiscount = Math.max(subtotal - discount, 0);
  const freeShipping = afterDiscount >= shipping.freeOverCents;
  const shippingCost = items.length === 0 ? 0 : freeShipping ? 0 : shipping.flatCents;
  const tax = Math.round((afterDiscount * shipping.taxRatePercent) / 100);
  const total = afterDiscount + shippingCost + tax;

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const valid = useMemo(() => {
    return (
      form.name.trim().length >= 2 &&
      /^\S+@\S+\.\S+$/.test(form.email) &&
      form.phone.trim().length >= 7 &&
      form.line1.trim().length >= 3 &&
      form.city.trim().length >= 2 &&
      form.country.trim().length >= 2
    );
  }, [form]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!valid) {
      setError("Please complete all required fields.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientToken: tokenRef.current,
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            color: i.color,
            size: i.size,
          })),
          couponCode: coupon?.code,
          customer: { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() },
          address: {
            line1: form.line1.trim(),
            line2: form.line2.trim() || undefined,
            city: form.city.trim(),
            postalCode: form.postalCode.trim() || undefined,
            country: form.country.trim(),
          },
          paymentMethod: form.paymentMethod,
          notes: form.notes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not place your order");

      clear();
      toast.success(`Order ${data.orderNumber} placed successfully`);
      router.push(`/checkout/success/${data.orderNumber}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="container-x py-16">
        <EmptyState
          title="Nothing to check out"
          description="Your bag is empty — add a timepiece first."
          action={
            <Link href="/shop" className="btn-gold">
              Browse watches
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="container-x py-10 sm:py-14">
      <Reveal>
        <nav className="text-xs text-muted" aria-label="Breadcrumb">
          Home <span className="mx-1.5 text-gold">/</span> Bag{" "}
          <span className="mx-1.5 text-gold">/</span> <span className="text-fg">Checkout</span>
        </nav>
        <h1 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">Checkout</h1>
        <p className="mt-1.5 text-sm text-muted">
          {signedIn ? "Welcome back — your details have been prefilled." : "Guest checkout — no account required."}
        </p>
      </Reveal>

      <form onSubmit={submit} className="mt-9 grid gap-8 lg:grid-cols-[1fr_400px]">
        {/* ============ LEFT ============ */}
        <div className="space-y-8">
          {/* Contact */}
          <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
            <SectionTitle step="1" title="Contact information" />
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Full name *">
                <input
                  className="input"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  required
                  autoComplete="name"
                  placeholder="Alexandra Reyes"
                />
              </Field>
              <Field label="Phone number *">
                <input
                  className="input"
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  required
                  autoComplete="tel"
                  placeholder="+1 (555) 000-1234"
                />
              </Field>
              <Field label="Email address *" className="sm:col-span-2">
                <input
                  className="input"
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                />
              </Field>
            </div>
          </section>

          {/* Address */}
          <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
            <SectionTitle step="2" title="Delivery address" />
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Street address *" className="sm:col-span-2">
                <input
                  className="input"
                  value={form.line1}
                  onChange={(e) => set("line1", e.target.value)}
                  required
                  autoComplete="address-line1"
                  placeholder="House / street number"
                />
              </Field>
              <Field label="Apartment, suite (optional)" className="sm:col-span-2">
                <input
                  className="input"
                  value={form.line2}
                  onChange={(e) => set("line2", e.target.value)}
                  autoComplete="address-line2"
                  placeholder="Floor, apartment…"
                />
              </Field>
              <Field label="City *">
                <input
                  className="input"
                  value={form.city}
                  onChange={(e) => set("city", e.target.value)}
                  required
                  autoComplete="address-level2"
                  placeholder="New York"
                />
              </Field>
              <Field label="Postal code">
                <input
                  className="input"
                  value={form.postalCode}
                  onChange={(e) => set("postalCode", e.target.value)}
                  autoComplete="postal-code"
                  placeholder="10001"
                />
              </Field>
              <Field label="Country *" className="sm:col-span-2">
                <select
                  className="input cursor-pointer"
                  value={form.country}
                  onChange={(e) => set("country", e.target.value)}
                  required
                >
                  {COUNTRIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
            </div>
          </section>

          {/* Payment */}
          <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
            <SectionTitle step="3" title="Payment method" />
            <div className="mt-5 space-y-3">
              {payment.cod && (
                <PaymentOption
                  selected={form.paymentMethod === "cod"}
                  onSelect={() => set("paymentMethod", "cod")}
                  icon={<Banknote size={18} />}
                  title="Cash on delivery"
                  subtitle="Pay in cash when your order arrives at your door."
                />
              )}
              {payment.bank && (
                <PaymentOption
                  selected={form.paymentMethod === "bank_transfer"}
                  onSelect={() => set("paymentMethod", "bank_transfer")}
                  icon={<ShieldCheck size={18} />}
                  title="Bank transfer"
                  subtitle="Transfer the total to our account — we ship once funds land."
                />
              )}
              {form.paymentMethod === "bank_transfer" && payment.bank && (
                <pre className="whitespace-pre-wrap rounded-xl border border-line bg-elev p-4 font-mono text-xs leading-relaxed text-muted">
                  {payment.bankDetails}
                </pre>
              )}
            </div>

            <div className="mt-5">
              <Field label="Order notes (optional)">
                <textarea
                  className="input resize-none"
                  rows={2}
                  value={form.notes}
                  onChange={(e) => set("notes", e.target.value)}
                  placeholder="Gift wrap, delivery instructions…"
                  maxLength={500}
                />
              </Field>
            </div>
          </section>
        </div>

        {/* ============ RIGHT: SUMMARY ============ */}
        <aside className="h-fit rounded-2xl border border-line bg-elev p-6 lg:sticky lg:top-28">
          <h2 className="font-display text-lg font-semibold">Your order</h2>

          <ul className="mt-4 space-y-3.5 border-b border-line pb-5">
            {items.map((i) => (
              <li key={`${i.productId}-${i.color}-${i.size}`} className="flex gap-3">
                <span className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-bg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={i.image} alt="" className="h-full w-full object-cover" />
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-white">
                    {i.quantity}
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{i.name}</span>
                  <span className="block text-xs text-muted">
                    {[i.color, i.size].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="text-sm font-semibold">
                  {formatPrice(i.priceCents * i.quantity)}
                </span>
              </li>
            ))}
          </ul>

          {coupon && (
            <div className="mt-4 flex items-center justify-between rounded-lg bg-gold-soft px-3 py-2.5 text-sm">
              <span className="flex items-center gap-2 font-semibold text-gold-dark dark:text-gold">
                <Tag size={14} /> {coupon.code}
              </span>
              <button type="button" onClick={removeCoupon} className="text-xs text-muted underline hover:text-fg">
                remove
              </button>
            </div>
          )}

          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between text-muted">
              <span>Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between font-semibold text-gold">
                <span>Discount</span>
                <span>−{formatPrice(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-muted">
              <span className="flex items-center gap-1.5">
                <Truck size={13} /> Shipping
              </span>
              <span>{shippingCost === 0 ? <span className="text-emerald-600 dark:text-emerald-400">Free</span> : formatPrice(shippingCost)}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Tax ({shipping.taxRatePercent}%)</span>
              <span>{formatPrice(tax)}</span>
            </div>
            <div className="flex items-center justify-between border-t border-line pt-3 text-base font-bold">
              <span>Total</span>
              <span>{formatPrice(total)}</span>
            </div>
            {!freeShipping && (
              <p className="text-xs text-gold">
                Add {formatPrice(shipping.freeOverCents - afterDiscount)} more for free shipping.
              </p>
            )}
          </div>

          {error && (
            <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-gold mt-5 w-full py-4"
          >
            {submitting ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}
            {submitting ? "Placing order…" : `Place order — ${formatPrice(total)}`}
          </button>

          <p className="mt-3 text-center text-[11px] leading-relaxed text-muted">
            By placing this order you agree to our terms of sale. Your information is encrypted
            and never shared.
          </p>
        </aside>
      </form>
    </div>
  );
}

function SectionTitle({ step, title }: { step: string; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold text-xs font-bold text-white">
        {step}
      </span>
      <h2 className="font-display text-lg font-semibold">{title}</h2>
    </div>
  );
}

function PaymentOption({
  selected,
  onSelect,
  icon,
  title,
  subtitle,
}: {
  selected: boolean;
  onSelect: () => void;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full items-start gap-3.5 rounded-xl border-2 p-4 text-left transition",
        selected ? "border-gold bg-gold-soft dark:bg-gold/10" : "border-line hover:border-gold/50"
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
          selected ? "bg-gold text-white" : "bg-elev text-muted"
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-sm font-semibold">
          {title}
          {selected && <Badge tone="gold">Selected</Badge>}
        </span>
        <span className="mt-0.5 block text-xs text-muted">{subtitle}</span>
      </span>
      <span
        className={cn(
          "mt-1 h-4 w-4 shrink-0 rounded-full border-2",
          selected ? "border-gold bg-gold" : "border-line"
        )}
      />
    </button>
  );
}


