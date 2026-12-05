"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PackageSearch, LoaderCircle, Truck, MapPin, Check } from "lucide-react";
import { formatPrice, formatDateTime } from "@/lib/format";
import { Reveal } from "@/components/motion";
import { Badge, Stars } from "@/components/ui";
import { cn } from "@/lib/utils";

const STEPS = [
  { key: "pending", label: "Pending", desc: "Order received" },
  { key: "confirmed", label: "Confirmed", desc: "Order verified by our team" },
  { key: "processing", label: "Processing", desc: "Being prepared & inspected" },
  { key: "shipped", label: "Shipped", desc: "On its way to you" },
  { key: "delivered", label: "Delivered", desc: "Enjoy your timepiece" },
];

type TrackOrder = {
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  carrier: string | null;
  trackingNumber: string | null;
  createdAt: string;
  destination: string;
  totalCents: number;
  history: { status: string; at: string; note?: string }[];
  items: { name: string; image: string | null; quantity: number; subtotalCents: number }[];
};

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="container-x py-20" />}>
      <TrackInner />
    </Suspense>
  );
}

function TrackInner() {
  const params = useSearchParams();
  const [number, setNumber] = useState(params.get("number") ?? "");
  const [order, setOrder] = useState<TrackOrder | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const search = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!number.trim()) return;
    setLoading(true);
    setError("");
    setOrder(null);
    try {
      const res = await fetch(`/api/orders/track?number=${encodeURIComponent(number.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Order not found");
      setOrder(data.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order not found");
    } finally {
      setLoading(false);
      setSearched(true);
    }
  };

  const stepIndex = order ? STEPS.findIndex((s) => s.key === order.status) : -1;
  const isTerminal = order && (order.status === "cancelled" || order.status === "rejected");

  return (
    <div className="container-x max-w-3xl py-12 sm:py-16">
      <Reveal className="text-center">
        <p className="eyebrow">Order tracking</p>
        <h1 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">Where is my order?</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-muted">
          Enter the order number from your confirmation email — e.g.{" "}
          <span className="font-mono font-semibold text-fg">WS-20261128-K3M9</span>
        </p>
      </Reveal>

      <Reveal delay={0.08}>
        <form onSubmit={search} className="mx-auto mt-8 flex max-w-xl gap-2.5">
          <input
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            placeholder="WS-YYYYMMDD-XXXX"
            className="input font-mono uppercase"
            aria-label="Order number"
          />
          <button type="submit" disabled={loading} className="btn-gold shrink-0 px-6">
            {loading ? <LoaderCircle size={16} className="animate-spin" /> : <PackageSearch size={16} />}
            Track
          </button>
        </form>
      </Reveal>

      {error && (
        <p className="mx-auto mt-6 max-w-xl rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </p>
      )}

      {order && (
        <div className="mt-10 space-y-6">
          {/* Header */}
          <Reveal className="rounded-2xl border border-line bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-sm font-bold text-gold">{order.orderNumber}</p>
                <p className="mt-1 text-xs text-muted">Placed {formatDateTime(order.createdAt)}</p>
              </div>
              <div className="flex gap-2">
                <Badge tone={isTerminal ? "danger" : order.status === "delivered" ? "success" : "gold"}>
                  {order.status}
                </Badge>
                <Badge tone={order.paymentStatus === "paid" ? "success" : "warning"}>
                  {order.paymentStatus === "paid" ? "Paid" : "Unpaid"}
                </Badge>
              </div>
            </div>

            {order.trackingNumber && (
              <p className="mt-4 flex items-center gap-2 rounded-xl bg-elev px-4 py-3 text-sm">
                <Truck size={15} className="text-gold" />
                <span className="font-semibold">{order.carrier ?? "Carrier"}</span>
                <span className="font-mono text-muted">{order.trackingNumber}</span>
              </p>
            )}
          </Reveal>

          {/* Timeline */}
          <Reveal delay={0.06} className="rounded-2xl border border-line bg-card p-5 sm:p-7">
            <h2 className="font-display text-lg font-semibold">Progress</h2>

            {isTerminal ? (
              <p className="mt-4 rounded-xl bg-red-50 px-4 py-4 text-sm font-medium text-red-700 dark:bg-red-950/40 dark:text-red-400">
                This order was {order.status}. {order.history.at(-1)?.note ?? ""}
              </p>
            ) : (
              <ol className="mt-6 space-y-0">
                {STEPS.map((step, i) => {
                  const done = i <= stepIndex;
                  const current = i === stepIndex;
                  return (
                    <li key={step.key} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <span
                          className={cn(
                            "flex h-9 w-9 items-center justify-center rounded-full border-2 transition",
                            done ? "border-gold bg-gold text-white" : "border-line bg-bg text-muted",
                            current && "animate-pulseSoft"
                          )}
                        >
                          {done ? <Check size={15} strokeWidth={3} /> : i + 1}
                        </span>
                        {i < STEPS.length - 1 && (
                          <span className={cn("my-1 h-10 w-0.5", i < stepIndex ? "bg-gold" : "bg-line")} />
                        )}
                      </div>
                      <div className={cn("pb-7 pt-1.5", i === STEPS.length - 1 && "pb-0")}>
                        <p className={cn("text-sm font-semibold", !done && "text-muted")}>{step.label}</p>
                        <p className="text-xs text-muted">{step.desc}</p>
                        {order.history.find((h) => h.status === step.key) && (
                          <p className="mt-0.5 text-[11px] text-muted">
                            {formatDateTime(order.history.find((h) => h.status === step.key)!.at)}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </Reveal>

          {/* Items */}
          <Reveal delay={0.12} className="rounded-2xl border border-line bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Items</h2>
              <span className="flex items-center gap-1.5 text-sm text-muted">
                <MapPin size={14} className="text-gold" /> {order.destination}
              </span>
            </div>
            <ul className="mt-4 space-y-3.5">
              {order.items.map((i, idx) => (
                <li key={idx} className="flex items-center gap-3.5">
                  <span className="h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-elev">
                    {i.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={i.image} alt="" className="h-full w-full object-cover" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block truncate font-medium">{i.name}</span>
                    <span className="text-xs text-muted">Qty {i.quantity}</span>
                  </span>
                  <span className="text-sm font-semibold">{formatPrice(i.subtotalCents)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
              <span className="text-sm font-semibold">Order total</span>
              <span className="font-semibold">{formatPrice(order.totalCents)}</span>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-muted">
              <Stars rating={5} size={12} /> Rated 5★ by thousands of collectors
            </div>
          </Reveal>
        </div>
      )}

      {searched && !order && !error && !loading && (
        <p className="mt-8 text-center text-sm text-muted">No order matches that number.</p>
      )}
    </div>
  );
}
