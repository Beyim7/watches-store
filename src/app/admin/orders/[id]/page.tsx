"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  LoaderCircle,
  Printer,
  Save,
  Truck,
  MapPin,
  User,
  Banknote,
} from "lucide-react";
import { toast } from "sonner";
import { formatPrice, formatDateTime } from "@/lib/format";
import { Badge, Field } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { cn } from "@/lib/utils";

type Detail = {
  id: number;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  customer: {
    name: string;
    email: string;
    phone: string;
    registered: boolean;
    userId: number | null;
    joinedAt: string | null;
  };
  address: { line1: string; line2: string | null; city: string; postalCode: string | null; country: string };
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  couponCode: string | null;
  notes: string | null;
  carrier: string | null;
  trackingNumber: string | null;
  createdAt: string;
  updatedAt: string;
  history: { status: string; at: string; note?: string }[];
  items: {
    id: number;
    productId: number | null;
    name: string;
    slug: string | null;
    image: string | null;
    brand: string | null;
    unitPriceCents: number;
    quantity: number;
    subtotalCents: number;
    color: string | null;
    size: string | null;
  }[];
};

const ALL_STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "rejected"] as const;

const STATUS_TONE: Record<string, "default" | "gold" | "success" | "danger" | "warning" | "info"> = {
  pending: "warning",
  confirmed: "info",
  processing: "info",
  shipped: "gold",
  delivered: "success",
  cancelled: "danger",
  rejected: "danger",
};

export default function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState<number | null>(null);
  const [order, setOrder] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    status: "pending",
    note: "",
    carrier: "",
    trackingNumber: "",
    paymentStatus: "unpaid",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    params.then(({ id: raw }) => setId(Number(raw)));
  }, [params]);

  const load = useCallback(async (orderId: number) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load");
      setOrder(data.order as Detail);
      setForm((f) => ({
        ...f,
        status: data.order.status,
        carrier: data.order.carrier ?? "",
        trackingNumber: data.order.trackingNumber ?? "",
        paymentStatus: data.order.paymentStatus,
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load order");
    }
  }, []);

  useEffect(() => {
    if (id) load(id);
  }, [id, load]);

  const save = async () => {
    if (!order) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: form.status,
          note: form.note || undefined,
          carrier: form.carrier,
          trackingNumber: form.trackingNumber,
          paymentStatus: form.paymentStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update");
      toast.success("Order updated");
      setForm((f) => ({ ...f, note: "" }));
      load(order.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  if (error) {
    return (
      <p className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{error}</p>
    );
  }

  if (!order || id === null) {
    return (
      <div className="flex justify-center py-24 text-gold">
        <LoaderCircle size={24} className="animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-muted transition hover:text-gold"
          >
            <ChevronLeft size={14} /> Back to orders
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-xl font-bold sm:text-2xl">{order.orderNumber}</h1>
            <Badge tone={STATUS_TONE[order.status] ?? "default"}>{order.status}</Badge>
            <Badge tone={order.paymentStatus === "paid" ? "success" : "warning"}>
              {order.paymentStatus}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted">
            Placed {formatDateTime(order.createdAt)} · Updated {formatDateTime(order.updatedAt)}
          </p>
        </div>
        <Link
          href={`/admin/orders/${order.id}/invoice`}
          target="_blank"
          className="btn-dark px-5 py-2.5 text-xs"
        >
          <Printer size={14} /> Print invoice
        </Link>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          {/* Items */}
          <Reveal className="overflow-hidden rounded-2xl border border-line bg-card">
            <div className="border-b border-line px-5 py-4">
              <h2 className="font-display text-lg font-semibold">Items ({order.items.length})</h2>
            </div>
            <ul className="divide-y divide-line">
              {order.items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 px-5 py-4">
                  <span className="h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-elev">
                    {i.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={i.image} alt="" className="h-full w-full object-cover" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    {i.slug ? (
                      <Link href={`/product/${i.slug}`} target="_blank" className="block truncate font-medium hover:text-gold">
                        {i.name}
                      </Link>
                    ) : (
                      <span className="block truncate font-medium">{i.name}</span>
                    )}
                    <span className="text-xs text-muted">
                      {i.brand ? `${i.brand} · ` : ""} {formatPrice(i.unitPriceCents)} × {i.quantity}
                      {[i.color, i.size].filter(Boolean).length
                        ? ` · ${[i.color, i.size].filter(Boolean).join(" · ")}`
                        : ""}
                    </span>
                  </span>
                  <span className="font-semibold">{formatPrice(i.subtotalCents)}</span>
                </li>
              ))}
            </ul>
            <div className="space-y-1.5 border-t border-line bg-elev/60 px-5 py-4 text-sm">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span> <span>{formatPrice(order.subtotalCents)}</span>
              </div>
              {order.discountCents > 0 && (
                <div className="flex justify-between text-gold">
                  <span>Discount {order.couponCode ? `(${order.couponCode})` : ""}</span>
                  <span>−{formatPrice(order.discountCents)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted">
                <span>Shipping</span>
                <span>{order.shippingCents === 0 ? "Free" : formatPrice(order.shippingCents)}</span>
              </div>
              <div className="flex justify-between text-muted">
                <span>Tax</span> <span>{formatPrice(order.taxCents)}</span>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-base font-bold">
                <span>Total</span> <span>{formatPrice(order.totalCents)}</span>
              </div>
            </div>
          </Reveal>

          {/* History */}
          <Reveal className="rounded-2xl border border-line bg-card p-5">
            <h2 className="font-display text-lg font-semibold">Status history</h2>
            <ol className="mt-4 space-y-3.5">
              {order.history.length === 0 && <li className="text-sm text-muted">No updates yet.</li>}
              {[...order.history].reverse().map((h, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-gold" />
                  <span>
                    <span className="font-semibold capitalize">{h.status}</span>
                    <span className="ml-2 text-xs text-muted">{formatDateTime(h.at)}</span>
                    {h.note && <span className="block text-xs text-muted">“{h.note}”</span>}
                  </span>
                </li>
              ))}
            </ol>
          </Reveal>

          {order.notes && (
            <Reveal className="rounded-2xl border border-dashed border-gold/50 bg-gold-soft p-5 dark:bg-gold/10">
              <h2 className="text-sm font-bold text-gold-dark dark:text-gold">Customer note</h2>
              <p className="mt-1.5 text-sm text-muted">{order.notes}</p>
            </Reveal>
          )}
        </div>

        {/* Side */}
        <div className="space-y-5">
          {/* Update status */}
          <Reveal className="rounded-2xl border border-line bg-card p-5">
            <h2 className="font-display text-lg font-semibold">Update order</h2>
            <div className="mt-4 space-y-3.5">
              <Field label="Status">
                <select
                  className="input cursor-pointer"
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                >
                  {ALL_STATUSES.map((s) => (
                    <option key={s} value={s} className="capitalize">
                      {s}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Payment status">
                <select
                  className="input cursor-pointer"
                  value={form.paymentStatus}
                  onChange={(e) => setForm((f) => ({ ...f, paymentStatus: e.target.value }))}
                >
                  <option value="unpaid">Unpaid</option>
                  <option value="paid">Paid</option>
                </select>
              </Field>
              <Field label="Carrier">
                <input
                  className="input"
                  value={form.carrier}
                  onChange={(e) => setForm((f) => ({ ...f, carrier: e.target.value }))}
                  placeholder="FedEx, DHL…"
                />
              </Field>
              <Field label="Tracking number">
                <input
                  className="input font-mono"
                  value={form.trackingNumber}
                  onChange={(e) => setForm((f) => ({ ...f, trackingNumber: e.target.value }))}
                  placeholder="JD0145529833"
                />
              </Field>
              <Field label="Note to customer (optional)">
                <input
                  className="input"
                  value={form.note}
                  onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                  maxLength={300}
                  placeholder="Added to their notification"
                />
              </Field>
              <button onClick={save} disabled={saving} className="btn-gold w-full py-3">
                {saving ? <LoaderCircle size={15} className="animate-spin" /> : <Save size={15} />}
                Save update
              </button>
              <p className="text-[11px] leading-relaxed text-muted">
                Status changes notify the customer automatically. Cancelling or rejecting releases
                the reserved stock.
              </p>
            </div>
          </Reveal>

          {/* Customer */}
          <Reveal className="rounded-2xl border border-line bg-card p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <User size={16} className="text-gold" /> Customer
            </h2>
            <div className="mt-3.5 space-y-2 text-sm">
              <p className="font-semibold">{order.customer.name}</p>
              <a href={`mailto:${order.customer.email}`} className="block text-muted hover:text-gold">
                {order.customer.email}
              </a>
              <a href={`tel:${order.customer.phone}`} className="block text-muted hover:text-gold">
                {order.customer.phone}
              </a>
              <p className="text-xs text-muted">
                {order.customer.registered ? `Registered · joined ${order.customer.joinedAt}` : "Guest checkout"}
              </p>
              {order.customer.userId && (
                <Link
                  href={`/admin/customers/${order.customer.userId}`}
                  className="inline-block text-xs font-semibold text-gold hover:underline"
                >
                  View customer profile →
                </Link>
              )}
            </div>
          </Reveal>

          {/* Address */}
          <Reveal className="rounded-2xl border border-line bg-card p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <MapPin size={16} className="text-gold" /> Delivery address
            </h2>
            <p className="mt-3.5 text-sm leading-relaxed text-muted">
              {order.address.line1}
              {order.address.line2 ? `, ${order.address.line2}` : ""}
              <br />
              {order.address.city}
              {order.address.postalCode ? ` ${order.address.postalCode}` : ""}, {order.address.country}
            </p>
          </Reveal>

          {/* Payment */}
          <Reveal className="rounded-2xl border border-line bg-card p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <Banknote size={16} className="text-gold" /> Payment
            </h2>
            <div className="mt-3.5 space-y-1.5 text-sm">
              <p className="flex items-center gap-2">
                <Truck size={14} className="text-muted" />
                <span className="capitalize">
                  {order.paymentMethod === "cod" ? "Cash on delivery" : "Bank transfer"}
                </span>
              </p>
              <p className={cn("font-semibold", order.paymentStatus === "paid" ? "text-emerald-600" : "text-amber-600")}>
                {order.paymentStatus === "paid" ? "Payment received" : "Awaiting payment"}
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
