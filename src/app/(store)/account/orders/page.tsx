"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, LoaderCircle, Package, XCircle, Truck, MapPin } from "lucide-react";
import { toast } from "sonner";
import { formatPrice } from "@/lib/format";
import { Badge, EmptyState, ConfirmDialog } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { cn } from "@/lib/utils";

type OrderListItem = {
  id: number;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  couponCode: string | null;
  carrier: string | null;
  trackingNumber: string | null;
  createdAt: string;
  history: { status: string; at: string; note?: string }[];
  items: { name: string; image: string | null; quantity: number }[];
};

type OrderDetail = Omit<OrderListItem, "items"> & {
  address: { line1: string; line2: string | null; city: string; postalCode: string | null; country: string };
  notes: string | null;
  canCancel: boolean;
  items: {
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

const STATUS_TONE: Record<string, "default" | "gold" | "success" | "danger" | "warning" | "info"> = {
  pending: "warning",
  confirmed: "info",
  processing: "info",
  shipped: "gold",
  delivered: "success",
  cancelled: "danger",
  rejected: "danger",
};

export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [openNumber, setOpenNumber] = useState<string | null>(null);
  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(() => {
    fetch("/api/account/orders")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items?: OrderListItem[] }) => setOrders(data.items ?? []))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const toggle = async (orderNumber: string) => {
    if (openNumber === orderNumber) {
      setOpenNumber(null);
      setDetail(null);
      return;
    }
    setOpenNumber(orderNumber);
    setDetailLoading(true);
    setDetail(null);
    try {
      const res = await fetch(`/api/account/orders/${orderNumber}`);
      const data = await res.json();
      if (res.ok) setDetail(data.order as OrderDetail);
    } finally {
      setDetailLoading(false);
    }
  };

  const cancelOrder = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/account/orders/${cancelTarget}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not cancel order");
      toast.success(`Order ${cancelTarget} cancelled`);
      setCancelTarget(null);
      setOpenNumber(null);
      setDetail(null);
      load();
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20 text-gold">
        <LoaderCircle size={22} className="animate-spin" />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={<Package size={24} />}
        title="No orders yet"
        description="When you place an order, it will appear here with live tracking."
        action={
          <Link href="/shop" className="btn-gold">
            Start shopping
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="font-display text-xl font-semibold">Order history</h2>

      {orders.map((o) => (
        <Reveal key={o.orderNumber}>
          <article className="overflow-hidden rounded-2xl border border-line bg-card">
            <button
              onClick={() => toggle(o.orderNumber)}
              className="flex w-full flex-wrap items-center gap-4 px-5 py-4 text-left transition hover:bg-elev/60"
              aria-expanded={openNumber === o.orderNumber}
            >
              <div className="min-w-0 flex-1">
                <p className="font-mono text-sm font-bold text-gold">{o.orderNumber}</p>
                <p className="mt-0.5 text-xs text-muted">{o.createdAt}</p>
              </div>

              <div className="hidden gap-1.5 sm:flex">
                {o.items.slice(0, 3).map((i, idx) => (
                  <span key={idx} className="h-10 w-9 overflow-hidden rounded-md bg-elev">
                    {i.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={i.image} alt="" className="h-full w-full object-cover" />
                    )}
                  </span>
                ))}
              </div>

              <span className="font-semibold">{formatPrice(o.totalCents)}</span>
              <Badge tone={STATUS_TONE[o.status] ?? "default"}>{o.status}</Badge>
              <ChevronDown
                size={17}
                className={cn(
                  "text-muted transition-transform",
                  openNumber === o.orderNumber && "rotate-180"
                )}
              />
            </button>

            {openNumber === o.orderNumber && (
              <div className="border-t border-line px-5 py-5">
                {detailLoading || !detail ? (
                  <div className="flex justify-center py-8 text-gold">
                    <LoaderCircle size={20} className="animate-spin" />
                  </div>
                ) : (
                  <div className="space-y-5">
                    {/* Items */}
                    <ul className="space-y-3">
                      {detail.items.map((i, idx) => (
                        <li key={idx} className="flex items-center gap-3.5">
                          <span className="h-14 w-12 shrink-0 overflow-hidden rounded-xl bg-elev">
                            {i.image && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={i.image} alt="" className="h-full w-full object-cover" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            {i.slug ? (
                              <Link href={`/product/${i.slug}`} className="block truncate text-sm font-medium hover:text-gold">
                                {i.name}
                              </Link>
                            ) : (
                              <span className="block truncate text-sm font-medium">{i.name}</span>
                            )}
                            <span className="text-xs text-muted">
                              {i.brand ? `${i.brand} · ` : ""}Qty {i.quantity}
                              {[i.color, i.size].filter(Boolean).length
                                ? ` · ${[i.color, i.size].filter(Boolean).join(" · ")}`
                                : ""}
                            </span>
                          </span>
                          <span className="text-sm font-semibold">{formatPrice(i.subtotalCents)}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Totals + address */}
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div className="rounded-xl bg-elev p-4 text-sm">
                        <p className="flex items-center gap-1.5 font-semibold">
                          <MapPin size={14} className="text-gold" /> Delivery address
                        </p>
                        <p className="mt-1.5 text-muted">
                          {detail.address.line1}
                          {detail.address.line2 ? `, ${detail.address.line2}` : ""}, {detail.address.city}
                          {detail.address.postalCode ? ` ${detail.address.postalCode}` : ""},{" "}
                          {detail.address.country}
                        </p>
                        {detail.trackingNumber && (
                          <p className="mt-2 flex items-center gap-1.5 text-muted">
                            <Truck size={14} className="text-gold" />
                            {detail.carrier} · <span className="font-mono">{detail.trackingNumber}</span>
                          </p>
                        )}
                        {detail.notes && <p className="mt-2 text-xs text-muted">Note: {detail.notes}</p>}
                      </div>

                      <div className="space-y-1.5 rounded-xl bg-elev p-4 text-sm">
                        <div className="flex justify-between text-muted">
                          <span>Subtotal</span> <span>{formatPrice(detail.subtotalCents)}</span>
                        </div>
                        {detail.discountCents > 0 && (
                          <div className="flex justify-between text-gold">
                            <span>Discount {detail.couponCode ? `(${detail.couponCode})` : ""}</span>
                            <span>−{formatPrice(detail.discountCents)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-muted">
                          <span>Shipping</span>
                          <span>{detail.shippingCents === 0 ? "Free" : formatPrice(detail.shippingCents)}</span>
                        </div>
                        <div className="flex justify-between text-muted">
                          <span>Tax</span> <span>{formatPrice(detail.taxCents)}</span>
                        </div>
                        <div className="flex justify-between border-t border-line pt-2 font-bold">
                          <span>Total</span> <span>{formatPrice(detail.totalCents)}</span>
                        </div>
                        <p className="pt-1 text-xs text-muted">
                          {detail.paymentMethod === "cod" ? "Cash on delivery" : "Bank transfer"} ·{" "}
                          {detail.paymentStatus === "paid" ? "Paid" : "Payment pending"}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap gap-3">
                      <Link
                        href={`/track?number=${encodeURIComponent(detail.orderNumber)}`}
                        className="btn-ghost px-5 py-2.5 text-xs"
                      >
                        <Truck size={14} /> Track order
                      </Link>
                      {detail.canCancel && (
                        <button
                          onClick={() => setCancelTarget(detail.orderNumber)}
                          className="btn px-5 py-2.5 text-xs border border-red-300 text-red-600 transition hover:bg-red-50 dark:hover:bg-red-950/30"
                        >
                          <XCircle size={14} /> Cancel order
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </article>
        </Reveal>
      ))}

      <ConfirmDialog
        open={!!cancelTarget}
        title="Cancel this order?"
        message={`Order ${cancelTarget} will be cancelled and any reserved stock released. This cannot be undone.`}
        confirmLabel="Cancel order"
        destructive
        loading={cancelling}
        onConfirm={cancelOrder}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
