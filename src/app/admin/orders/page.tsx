"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, LoaderCircle, Search, Receipt } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { Badge, EmptyState, Pagination } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { cn } from "@/lib/utils";

type AdminOrder = {
  id: number;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  city: string;
  country: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalCents: number;
  couponCode: string | null;
  createdAt: string;
  itemCount: number;
};

const STATUSES = [
  "all",
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "rejected",
] as const;

const STATUS_TONE: Record<string, "default" | "gold" | "success" | "danger" | "warning" | "info"> = {
  pending: "warning",
  confirmed: "info",
  processing: "info",
  shipped: "gold",
  delivered: "success",
  cancelled: "danger",
  rejected: "danger",
};

export default function AdminOrdersPage() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [payment, setPayment] = useState("all");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<{ items: AdminOrder[]; total: number; page: number; pages: number }>({
    items: [],
    total: 0,
    page: 1,
    pages: 1,
  });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q) sp.set("q", q);
      if (status !== "all") sp.set("status", status);
      if (payment !== "all") sp.set("payment", payment);
      sp.set("page", String(page));
      const res = await fetch(`/api/admin/orders?${sp}`);
      const data = await res.json();
      setResult({ items: data.items ?? [], total: data.total ?? 0, page: data.page ?? 1, pages: data.pages ?? 1 });
    } finally {
      setLoading(false);
    }
  }, [q, status, payment, page]);

  useEffect(() => {
    const t = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  const exportHref = `/api/admin/orders/export${status !== "all" ? `?status=${status}` : ""}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Fulfilment</p>
          <h1 className="mt-1.5 font-display text-2xl font-semibold sm:text-3xl">Orders</h1>
          <p className="mt-1 text-sm text-muted">{result.total} order{result.total === 1 ? "" : "s"}</p>
        </div>
        <a href={exportHref} className="btn-ghost px-5 py-2.5 text-xs" download>
          <Download size={14} /> Export CSV
        </a>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-56 flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="Search order #, name, email, phone…"
            className="input pl-10"
          />
        </div>
        <select
          value={payment}
          onChange={(e) => { setPayment(e.target.value); setPage(1); }}
          className="input w-auto cursor-pointer"
        >
          <option value="all">All payments</option>
          <option value="cod">Cash on delivery</option>
          <option value="bank_transfer">Bank transfer</option>
        </select>
      </div>

      {/* Status pills */}
      <div className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => { setStatus(s); setPage(1); }}
            className={cn(
              "rounded-full border px-4 py-1.5 text-xs font-semibold capitalize transition",
              status === s ? "border-gold bg-gold text-white" : "border-line text-muted hover:border-gold hover:text-gold"
            )}
          >
            {s === "all" ? "All" : s}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        {loading && result.items.length === 0 ? (
          <div className="flex justify-center py-20 text-gold">
            <LoaderCircle size={22} className="animate-spin" />
          </div>
        ) : result.items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Receipt size={24} />}
              title="No orders match"
              description="Try a different status or search term."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-line bg-elev text-left text-[11px] uppercase tracking-wider text-muted">
                  <th className="px-5 py-3.5">Order</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Destination</th>
                  <th className="px-5 py-3.5">Items</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Date</th>
                </tr>
              </thead>
              <tbody className={cn(loading && "opacity-60")}>
                {result.items.map((o) => (
                  <tr key={o.id} className="border-b border-line/70 transition hover:bg-elev/50">
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="font-mono text-xs font-bold text-gold hover:underline"
                      >
                        {o.orderNumber}
                      </Link>
                      {o.couponCode && (
                        <span className="mt-1 block text-[10px] font-semibold uppercase text-muted">
                          coupon {o.couponCode}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="block font-medium">{o.customerName}</span>
                      <span className="block text-xs text-muted">{o.customerEmail}</span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-muted">
                      {o.city}, {o.country}
                    </td>
                    <td className="px-5 py-3.5">{o.itemCount}</td>
                    <td className="px-5 py-3.5">
                      <span className="block text-xs capitalize">
                        {o.paymentMethod === "cod" ? "COD" : "Bank"}
                      </span>
                      <span
                        className={cn(
                          "text-[11px] font-semibold",
                          o.paymentStatus === "paid" ? "text-emerald-600" : "text-amber-600"
                        )}
                      >
                        {o.paymentStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-semibold">{formatPrice(o.totalCents)}</td>
                    <td className="px-5 py-3.5">
                      <Badge tone={STATUS_TONE[o.status] ?? "default"}>{o.status}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-muted">{o.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination page={result.page} pages={result.pages} onChange={setPage} />
    </div>
  );
}
