"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, LoaderCircle, ShieldBan, ShieldCheck, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { formatPrice, formatDate, initials } from "@/lib/format";
import { Badge, Field, Modal, Stars } from "@/components/ui";
import { Reveal } from "@/components/motion";

type Detail = {
  customer: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    status: string;
    avatarColor: string;
    joinedAt: string;
  };
  orders: {
    id: number;
    orderNumber: string;
    status: string;
    paymentMethod: string;
    totalCents: number;
    createdAt: string;
  }[];
  addresses: { label: string; line1: string; city: string; country: string; isDefault: boolean }[];
  reviews: { rating: number; title: string; productName: string; createdAt: string }[];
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

export default function AdminCustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState<number | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [newPw, setNewPw] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (customerId: number) => {
    try {
      const res = await fetch(`/api/admin/customers/${customerId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load");
      setDetail(data as Detail);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    }
  }, []);

  useEffect(() => {
    params.then(({ id: raw }) => setId(Number(raw)));
  }, [params]);

  useEffect(() => {
    if (id) load(id);
  }, [id, load]);

  const patch = async (body: Record<string, unknown>, successMsg: string) => {
    if (!id) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/customers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      toast.success(successMsg);
      load(id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return <p className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{error}</p>;
  }
  if (!detail || id === null) {
    return (
      <div className="flex justify-center py-24 text-gold">
        <LoaderCircle size={24} className="animate-spin" />
      </div>
    );
  }

  const { customer, orders, addresses, reviews } = detail;
  const totalSpend = orders
    .filter((o) => !["cancelled", "rejected"].includes(o.status))
    .reduce((s, o) => s + o.totalCents, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/admin/customers"
            className="inline-flex items-center gap-1 text-xs font-semibold text-muted transition hover:text-gold"
          >
            <ChevronLeft size={14} /> Back to customers
          </Link>
          <div className="mt-2.5 flex items-center gap-4">
            <span
              className="flex h-14 w-14 items-center justify-center rounded-full text-lg font-bold text-white"
              style={{ backgroundColor: customer.avatarColor }}
            >
              {initials(customer.name)}
            </span>
            <div>
              <h1 className="font-display text-2xl font-semibold">{customer.name}</h1>
              <p className="text-sm text-muted">
                {customer.email} · Joined {customer.joinedAt}
              </p>
            </div>
          </div>
        </div>
        <div className="flex gap-2.5">
          <Badge tone={customer.status === "active" ? "success" : "danger"}>{customer.status}</Badge>
          <button
            onClick={() =>
              patch(
                { status: customer.status === "active" ? "banned" : "active" },
                customer.status === "active" ? "Customer suspended" : "Customer reactivated"
              )
            }
            disabled={busy}
            className={cnBtn(customer.status === "active" ? "text-red-600" : "text-emerald-600")}
          >
            {customer.status === "active" ? <ShieldBan size={14} /> : <ShieldCheck size={14} />}
            {customer.status === "active" ? "Suspend" : "Reactivate"}
          </button>
          <button onClick={() => setResetOpen(true)} disabled={busy} className={cnBtn("text-gold")}>
            <KeyRound size={14} /> Reset password
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 lg:col-span-3">
          {[
            { label: "Orders", value: String(orders.length) },
            { label: "Lifetime spend", value: formatPrice(totalSpend) },
            { label: "Phone", value: customer.phone ?? "—" },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl border border-line bg-card p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">{s.label}</p>
              <p className="mt-1.5 truncate font-display text-xl font-semibold">{s.value}</p>
            </div>
          ))}
        </div>

        {/* Orders */}
        <Reveal className="overflow-hidden rounded-2xl border border-line bg-card lg:col-span-2">
          <div className="border-b border-line px-5 py-4">
            <h2 className="font-display text-lg font-semibold">Order history</h2>
          </div>
          {orders.length === 0 ? (
            <p className="px-5 py-8 text-sm text-muted">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {orders.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5 text-sm">
                  <Link
                    href={`/admin/orders/${o.id}`}
                    className="font-mono text-xs font-bold text-gold hover:underline"
                  >
                    {o.orderNumber}
                  </Link>
                  <span className="text-xs text-muted">{formatDate(o.createdAt)}</span>
                  <span className="ml-auto font-semibold">{formatPrice(o.totalCents)}</span>
                  <Badge tone={STATUS_TONE[o.status] ?? "default"}>{o.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Reveal>

        {/* Side */}
        <div className="space-y-5">
          <Reveal className="rounded-2xl border border-line bg-card p-5">
            <h2 className="font-display text-lg font-semibold">Addresses</h2>
            {addresses.length === 0 ? (
              <p className="mt-2 text-sm text-muted">No saved addresses.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {addresses.map((a, i) => (
                  <li key={i} className="rounded-xl bg-elev p-3.5 text-sm">
                    <span className="flex items-center gap-2 font-semibold">
                      {a.label} {a.isDefault && <Badge tone="gold">Default</Badge>}
                    </span>
                    <span className="mt-1 block text-xs text-muted">
                      {a.line1}, {a.city}, {a.country}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Reveal>

          <Reveal className="rounded-2xl border border-line bg-card p-5">
            <h2 className="font-display text-lg font-semibold">Reviews</h2>
            {reviews.length === 0 ? (
              <p className="mt-2 text-sm text-muted">No reviews written.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {reviews.map((r, i) => (
                  <li key={i} className="border-b border-line pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">{r.productName}</span>
                      <Stars rating={r.rating} size={12} />
                    </div>
                    <p className="mt-1 text-sm text-muted">{r.title}</p>
                    <p className="text-[11px] text-muted">{r.createdAt}</p>
                  </li>
                ))}
              </ul>
            )}
          </Reveal>
        </div>
      </div>

      {/* Reset password dialog */}
      <Modal
        open={resetOpen}
        onClose={() => {
          setResetOpen(false);
          setNewPw("");
        }}
        maxWidth="max-w-md"
        label="Reset customer password"
      >
        <div className="p-6">
          <h3 className="font-display text-lg font-semibold">Reset customer password</h3>
          <p className="mt-1.5 text-sm text-muted">
            Set a new temporary password for {customer.email}. The customer should change it after
            signing in.
          </p>
          <div className="mt-4">
            <Field label="New password" hint="Minimum 8 characters.">
              <input
                type="text"
                className="input font-mono"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                placeholder="Min8chars"
              />
            </Field>
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={() => {
                setResetOpen(false);
                setNewPw("");
              }}
              className="btn-ghost px-5 py-2.5"
            >
              Cancel
            </button>
            <button
              onClick={async () => {
                if (newPw.length < 8) {
                  toast.error("Password must be at least 8 characters");
                  return;
                }
                await patch({ resetPassword: newPw }, "Password reset successfully");
                setResetOpen(false);
                setNewPw("");
              }}
              disabled={busy}
              className="btn-gold px-5 py-2.5"
            >
              {busy && <LoaderCircle size={14} className="animate-spin" />} Reset password
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function cnBtn(extra: string) {
  return `inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-xs font-semibold transition hover:border-gold ${extra}`;
}
