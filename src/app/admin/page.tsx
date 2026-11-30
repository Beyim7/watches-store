"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Boxes,
  Receipt,
  Users,
  Wallet,
  Clock,
  CircleCheck,
  AlertTriangle,
  ArrowUpRight,
  LoaderCircle,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatPrice } from "@/lib/format";
import { Badge, Stars } from "@/components/ui";
import { Counter, Reveal } from "@/components/motion";
import { cn } from "@/lib/utils";

type Stats = {
  totals: {
    products: number;
    activeProducts: number;
    orders: number;
    customers: number;
    revenueCents: number;
    pending: number;
    delivered: number;
    inProgress: number;
    lowStock: number;
    outOfStock: number;
    reviews: number;
    subscribers: number;
  };
  sales: { day: string; label: string; revenue: number; orders: number }[];
  statusDistribution: { status: string; count: number }[];
  topProducts: { name: string; brand: string; sold: number; priceCents: number; rating: number }[];
  recentOrders: {
    orderNumber: string;
    customerName: string;
    totalCents: number;
    status: string;
    createdAt: string;
    paymentMethod: string;
  }[];
  lowStock: { id: number; slug: string; name: string; stock: number; low_stock_threshold: number }[];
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

const PIE_COLORS: Record<string, string> = {
  pending: "#f59e0b",
  confirmed: "#0ea5e9",
  processing: "#6366f1",
  shipped: "#b08d57",
  delivered: "#10b981",
  cancelled: "#ef4444",
  rejected: "#991b1b",
};

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/stats")
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json()).error || "Failed to load");
        return r.json();
      })
      .then((data: Stats) => setStats(data))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load stats"));
  }, []);

  if (error) {
    return <p className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{error}</p>;
  }

  if (!stats) {
    return (
      <div className="flex justify-center py-24 text-gold">
        <LoaderCircle size={24} className="animate-spin" />
      </div>
    );
  }

  const { totals, sales, statusDistribution, topProducts, recentOrders, lowStock } = stats;

  const cards = [
    { label: "Total revenue", value: totals.revenueCents / 100, prefix: "$", decimals: 2, icon: Wallet, tone: "text-emerald-600", sub: `${totals.orders} orders all-time` },
    { label: "Total orders", value: totals.orders, icon: Receipt, tone: "text-sky-600", sub: `${totals.pending} awaiting confirmation` },
    { label: "Total products", value: totals.products, icon: Boxes, tone: "text-gold", sub: `${totals.activeProducts} active in store` },
    { label: "Total customers", value: totals.customers, icon: Users, tone: "text-violet-600", sub: `${totals.subscribers} newsletter subs` },
    { label: "Pending orders", value: totals.pending, icon: Clock, tone: "text-amber-600", sub: "Needs your attention" },
    { label: "Completed orders", value: totals.delivered, icon: CircleCheck, tone: "text-emerald-600", sub: `${totals.inProgress} in progress` },
    { label: "Low stock items", value: totals.lowStock, icon: AlertTriangle, tone: "text-red-500", sub: `${totals.outOfStock} out of stock` },
    { label: "Product reviews", value: totals.reviews, icon: TrendingUp, tone: "text-gold", sub: "Across all timepieces" },
  ];

  const pieData = statusDistribution
    .filter((s) => !["cancelled", "rejected"].includes(s.status) || s.count > 0)
    .map((s) => ({ name: s.status, value: s.count }));

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Overview</p>
          <h1 className="mt-1.5 font-display text-2xl font-semibold sm:text-3xl">Dashboard</h1>
        </div>
        <div className="flex gap-2.5">
          <Link href="/admin/products/new" className="btn-gold px-5 py-2.5 text-xs">
            + Add product
          </Link>
          <Link href="/admin/orders" className="btn-ghost px-5 py-2.5 text-xs">
            Manage orders
          </Link>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {cards.map((c, i) => (
          <Reveal key={c.label} delay={i * 0.04}>
            <div className="rounded-2xl border border-line bg-card p-4 transition hover:shadow-card sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted">{c.label}</p>
                <span className={cn("rounded-lg bg-elev p-2", c.tone)}>
                  <c.icon size={15} />
                </span>
              </div>
              <p className="mt-2.5 font-display text-2xl font-semibold sm:text-[27px]">
                <Counter value={c.value} prefix={c.prefix ?? ""} decimals={c.decimals ?? 0} />
              </p>
              <p className="mt-1 text-[11px] text-muted">{c.sub}</p>
            </div>
          </Reveal>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <Reveal className="rounded-2xl border border-line bg-card p-5">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">Sales — last 14 days</h2>
              <p className="text-xs text-muted">Revenue from confirmed orders</p>
            </div>
            <span className="rounded-full bg-gold-soft px-3 py-1 text-xs font-bold text-gold dark:bg-gold/10">
              ${((sales.reduce((s, d) => s + d.revenue, 0) / 100)).toLocaleString("en-US", { maximumFractionDigits: 0 })}
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sales} margin={{ top: 4, right: 8, left: -14, bottom: 0 }}>
                <defs>
                  <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#b08d57" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#b08d57" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line))" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: "rgb(var(--muted))" }}
                  tickLine={false}
                  axisLine={false}
                  interval={1}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "rgb(var(--muted))" }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => `$${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                />
                <Tooltip
                  formatter={(value) => [`$${(Number(value) / 100).toFixed(2)}`, "Revenue"] as [string, string]}
                  labelStyle={{ color: "rgb(var(--fg))" }}
                  contentStyle={{
                    background: "rgb(var(--card))",
                    border: "1px solid rgb(var(--line))",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#b08d57"
                  strokeWidth={2.5}
                  fill="url(#goldFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Reveal>

        <Reveal delay={0.08} className="rounded-2xl border border-line bg-card p-5">
          <h2 className="font-display text-lg font-semibold">Order statuses</h2>
          <p className="text-xs text-muted">Distribution across all orders</p>
          <div className="mt-4 h-56 w-full">
            {pieData.length === 0 ? (
              <p className="flex h-full items-center justify-center text-sm text-muted">No orders yet</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="58%"
                    outerRadius="88%"
                    paddingAngle={3}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={PIE_COLORS[entry.name] ?? "#b08d57"} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "rgb(var(--card))",
                      border: "1px solid rgb(var(--line))",
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-3.5 gap-y-1.5">
            {pieData.map((d) => (
              <span key={d.name} className="flex items-center gap-1.5 text-[11px] capitalize text-muted">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[d.name] ?? "#b08d57" }} />
                {d.name} ({d.value})
              </span>
            ))}
          </div>
        </Reveal>
      </div>

      {/* Bottom row */}
      <div className="grid gap-5 xl:grid-cols-3">
        {/* Recent orders */}
        <Reveal className="overflow-hidden rounded-2xl border border-line bg-card xl:col-span-2">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="font-display text-lg font-semibold">Recent orders</h2>
            <Link href="/admin/orders" className="flex items-center gap-1 text-xs font-semibold text-gold hover:underline">
              View all <ArrowUpRight size={13} />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[11px] uppercase tracking-wider text-muted">
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((o) => (
                  <tr key={o.orderNumber} className="border-b border-line/60 transition hover:bg-elev/60">
                    <td className="px-5 py-3">
                      <Link href={`/admin/orders`} className="font-mono text-xs font-bold text-gold hover:underline">
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="px-5 py-3">{o.customerName}</td>
                    <td className="px-5 py-3 font-semibold">{formatPrice(o.totalCents)}</td>
                    <td className="px-5 py-3">
                      <Badge tone={STATUS_TONE[o.status] ?? "default"}>{o.status}</Badge>
                    </td>
                    <td className="px-5 py-3 text-xs text-muted">{o.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>

        {/* Right column */}
        <div className="space-y-5">
          <Reveal className="rounded-2xl border border-line bg-card p-5">
            <h2 className="font-display text-lg font-semibold">Top sellers</h2>
            <ul className="mt-3.5 space-y-3">
              {topProducts.map((p, i) => (
                <li key={p.name} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gold-soft text-[11px] font-bold text-gold dark:bg-gold/10">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{p.name}</span>
                    <span className="text-[11px] text-muted">
                      {p.brand} · {formatPrice(p.priceCents)}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block text-sm font-bold">{p.sold}</span>
                    <span className="text-[10px] text-muted">sold</span>
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.08} className="rounded-2xl border border-red-200 bg-red-50/50 p-5 dark:border-red-900/60 dark:bg-red-950/20">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-red-700 dark:text-red-400">
              <AlertTriangle size={16} /> Low stock
            </h2>
            {lowStock.length === 0 ? (
              <p className="mt-2 text-sm text-muted">All products are adequately stocked.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {lowStock.map((p) => (
                  <li key={p.slug} className="flex items-center justify-between gap-3 text-sm">
                    <Link href={`/admin/products/${p.id}`} className="truncate hover:text-gold">
                      {p.name}
                    </Link>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                        p.stock === 0 ? "bg-red-600 text-white" : "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400"
                      )}
                    >
                      {p.stock} left
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/admin/products" className="mt-4 block text-xs font-semibold text-red-600 hover:underline dark:text-red-400">
              Manage inventory →
            </Link>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
