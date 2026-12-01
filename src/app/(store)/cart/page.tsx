"use client";

import Link from "next/link";
import { useState } from "react";
import { Minus, Plus, Trash2, ShoppingBag, Tag, ArrowRight, LoaderCircle, Check } from "lucide-react";
import { toast } from "sonner";
import { formatPrice } from "@/lib/format";
import { cartKey, useCart } from "@/components/cart";
import { EmptyState } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { cn } from "@/lib/utils";

export default function CartPage() {
  const { items, remove, setQuantity, subtotal, coupon, applyCoupon, removeCoupon, clear } = useCart();
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);

  const discount = coupon?.discountCents ?? 0;
  const afterDiscount = Math.max(subtotal - discount, 0);

  const apply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setChecking(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim(), subtotalCents: subtotal }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid coupon");
      applyCoupon(data.coupon);
      toast.success(`${data.coupon.code} applied — you save ${formatPrice(data.coupon.discountCents)}`);
      setCode("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not apply coupon");
    } finally {
      setChecking(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="container-x py-16">
        <h1 className="mb-8 font-display text-3xl font-semibold sm:text-4xl">Shopping bag</h1>
        <EmptyState
          icon={<ShoppingBag size={24} />}
          title="Your bag is empty"
          description="Every great collection starts with a single piece. Explore the Waleed Watches catalogue."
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
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="eyebrow">Step 1 of 3</p>
            <h1 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">Shopping bag</h1>
          </div>
          <button onClick={clear} className="text-xs font-semibold uppercase tracking-wider text-muted transition hover:text-red-500">
            Clear bag
          </button>
        </div>
      </Reveal>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        {/* Items */}
        <div className="space-y-4">
          {items.map((item) => {
            const key = cartKey(item);
            return (
              <Reveal key={key}>
                <article className="flex gap-4 rounded-2xl border border-line bg-card p-4 sm:gap-5 sm:p-5">
                  <Link
                    href={`/product/${item.slug}`}
                    className="h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-elev sm:h-36 sm:w-32"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover transition duration-500 hover:scale-105"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                          {item.brand}
                        </p>
                        <Link
                          href={`/product/${item.slug}`}
                          className="mt-0.5 block truncate text-base font-medium hover:text-gold"
                        >
                          {item.name}
                        </Link>
                        {(item.color || item.size) && (
                          <p className="mt-1 text-xs text-muted">
                            {[item.color, item.size].filter(Boolean).join(" · ")}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-muted">{formatPrice(item.priceCents)} each</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">{formatPrice(item.priceCents * item.quantity)}</p>
                        <button
                          onClick={() => remove(key)}
                          className="mt-2 inline-flex items-center gap-1 text-xs text-muted transition hover:text-red-500"
                        >
                          <Trash2 size={13} /> Remove
                        </button>
                      </div>
                    </div>

                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center rounded-full border border-line">
                        <button
                          onClick={() => setQuantity(key, item.quantity - 1)}
                          className="px-3 py-2 text-muted transition hover:text-fg"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="w-7 text-center text-sm font-semibold">{item.quantity}</span>
                        <button
                          onClick={() => setQuantity(key, item.quantity + 1)}
                          className="px-3 py-2 text-muted transition hover:text-fg"
                          aria-label="Increase quantity"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      {item.stock <= item.quantity && (
                        <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                          Max stock reached
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}

          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-sm font-semibold text-fg transition hover:text-gold"
          >
            ← Continue shopping
          </Link>
        </div>

        {/* Summary */}
        <div className="h-fit rounded-2xl border border-line bg-elev p-6 lg:sticky lg:top-28">
          <h2 className="font-display text-lg font-semibold">Order summary</h2>

          {/* Coupon */}
          <form onSubmit={apply} className="mt-4 flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Coupon code"
              className="input flex-1 uppercase"
              aria-label="Coupon code"
            />
            <button
              type="submit"
              disabled={checking}
              className="btn-ghost px-4 py-2.5 text-xs"
            >
              {checking ? <LoaderCircle size={14} className="animate-spin" /> : <Tag size={14} />}
              Apply
            </button>
          </form>

          {coupon && (
            <div className="mt-3 flex items-center justify-between rounded-xl bg-gold-soft px-3 py-2.5 text-sm">
              <span className="flex items-center gap-2 font-semibold text-gold-dark dark:text-gold">
                <Check size={14} /> {coupon.code}
              </span>
              <button onClick={removeCoupon} className="text-xs text-muted underline hover:text-fg">
                remove
              </button>
            </div>
          )}

          <div className="mt-5 space-y-2.5 border-t border-line pt-5 text-sm">
            <Row label={`Subtotal (${items.reduce((s, i) => s + i.quantity, 0)} items)`} value={formatPrice(subtotal)} />
            {discount > 0 && (
              <Row label="Discount" value={`−${formatPrice(discount)}`} accent />
            )}
            <Row label="Shipping" value="Calculated at checkout" muted />
            <Row label="Tax" value="Calculated at checkout" muted />
            <div className="mt-2 flex items-center justify-between border-t border-line pt-3.5 text-base font-bold">
              <span>Estimated total</span>
              <span>{formatPrice(afterDiscount)}</span>
            </div>
            <p className="text-xs text-muted">
              Final shipping &amp; tax shown at checkout. Free shipping over{" "}
              {formatPrice(50000)}.
            </p>
          </div>

          <Link href="/checkout" className="btn-gold mt-5 w-full py-4">
            Proceed to checkout <ArrowRight size={16} />
          </Link>
          <Link href="/shop" className="btn-ghost mt-2.5 w-full">
            Continue shopping
          </Link>

          <div className="mt-5 flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
            <span>COD</span>
            <span className="text-line">·</span>
            <span>Bank transfer</span>
            <span className="text-line">·</span>
            <span>Secure</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  accent,
  muted,
}: {
  label: string;
  value: string;
  accent?: boolean;
  muted?: boolean;
}) {
  return (
    <div className={cn("flex justify-between", accent ? "font-semibold text-gold" : muted ? "text-muted" : "")}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
