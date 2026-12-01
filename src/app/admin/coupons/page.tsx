"use client";

import { useCallback, useEffect, useState } from "react";
import { LoaderCircle, Pencil, Plus, Ticket, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { formatPrice } from "@/lib/format";
import { Badge, ConfirmDialog, EmptyState, Field, Modal, Toggle } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { cn } from "@/lib/utils";

type Coupon = {
  id: number;
  code: string;
  type: "percent" | "fixed";
  value: number;
  minSubtotalCents: number;
  startsAt: string | null;
  endsAt: string | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  description: string;
};

type Draft = Partial<Coupon>;

const EMPTY: Draft = {
  code: "",
  type: "percent",
  value: 10,
  minSubtotalCents: 0,
  startsAt: undefined,
  endsAt: undefined,
  usageLimit: null,
  isActive: true,
  description: "",
};

function toDateInput(iso: string | null | undefined): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

export default function AdminCouponsPage() {
  const [items, setItems] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Coupon | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    fetch("/api/admin/coupons")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items?: Coupon[] }) => setItems(data.items ?? []))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const save = async () => {
    if (!draft) return;
    if (!draft.code || draft.code.trim().length < 3) return toast.error("Enter a code (3+ characters)");
    if (!draft.value || draft.value <= 0) return toast.error("Enter a discount value");
    if (draft.type === "percent" && draft.value > 100) return toast.error("Percent cannot exceed 100");

    setSaving(true);
    try {
      const payload = {
        code: draft.code!.trim().toUpperCase().replace(/\s+/g, ""),
        type: draft.type,
        value: Number(draft.value),
        minSubtotalCents: Number(draft.minSubtotalCents) || 0,
        startsAt: draft.startsAt || undefined,
        endsAt: draft.endsAt || undefined,
        usageLimit: draft.usageLimit ?? null,
        isActive: draft.isActive ?? true,
        description: draft.description ?? "",
      };
      const res = await fetch(draft.id ? `/api/admin/coupons/${draft.id}` : "/api/admin/coupons", {
        method: draft.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      toast.success(draft.id ? "Coupon updated" : "Coupon created");
      setDraft(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (c: Coupon) => {
    try {
      const res = await fetch(`/api/admin/coupons/${c.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !c.isActive }),
      });
      if (!res.ok) throw new Error();
      toast.success(c.isActive ? `${c.code} deactivated` : `${c.code} activated`);
      load();
    } catch {
      toast.error("Could not update coupon");
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/coupons/${deleteTarget.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not delete");
      toast.success("Coupon deleted");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Promotions</p>
          <h1 className="mt-1.5 font-display text-2xl font-semibold sm:text-3xl">Coupons &amp; campaigns</h1>
          <p className="mt-1 text-sm text-muted">{items.length} code{items.length === 1 ? "" : "s"} created</p>
        </div>
        <button onClick={() => setDraft({ ...EMPTY })} className="btn-gold px-5 py-3 text-xs">
          <Plus size={15} /> New coupon
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        {loading ? (
          <div className="flex justify-center py-20 text-gold">
            <LoaderCircle size={22} className="animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Ticket size={24} />}
              title="No coupons yet"
              description="Create your first discount code to run a promotion."
              action={
                <button onClick={() => setDraft({ ...EMPTY })} className="btn-gold">
                  Create coupon
                </button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-line bg-elev text-left text-[11px] uppercase tracking-wider text-muted">
                  <th className="px-5 py-3.5">Code</th>
                  <th className="px-5 py-3.5">Discount</th>
                  <th className="px-5 py-3.5">Min. order</th>
                  <th className="px-5 py-3.5">Schedule</th>
                  <th className="px-5 py-3.5">Usage</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} className="border-b border-line/70 transition hover:bg-elev/50">
                    <td className="px-5 py-3.5">
                      <span className="font-mono text-sm font-bold text-gold">{c.code}</span>
                      <span className="mt-0.5 block max-w-52 truncate text-xs text-muted">{c.description}</span>
                    </td>
                    <td className="px-5 py-3.5 font-semibold">
                      {c.type === "percent" ? `${c.value}% off` : `${formatPrice(c.value)} off`}
                    </td>
                    <td className="px-5 py-3.5 text-muted">
                      {c.minSubtotalCents > 0 ? formatPrice(c.minSubtotalCents) : "—"}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-muted">
                      {c.startsAt ? c.startsAt.slice(0, 10) : "immediate"} →{" "}
                      {c.endsAt ? c.endsAt.slice(0, 10) : "no expiry"}
                    </td>
                    <td className="px-5 py-3.5">
                      {c.usedCount}
                      {c.usageLimit != null && <span className="text-muted"> / {c.usageLimit}</span>}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={c.isActive ? "success" : "default"}>
                        {c.isActive ? "Active" : "Paused"}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => toggle(c)}
                          className="rounded-xl border border-line px-3 py-2 text-[11px] font-semibold text-muted hover:border-gold hover:text-gold"
                        >
                          {c.isActive ? "Pause" : "Activate"}
                        </button>
                        <button
                          onClick={() => setDraft(c)}
                          className="rounded-xl border border-line p-2 text-muted hover:border-gold hover:text-gold"
                          aria-label="Edit"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(c)}
                          className="rounded-xl border border-line p-2 text-muted hover:border-red-400 hover:text-red-500"
                          aria-label="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Draft modal */}
      <Modal open={!!draft} onClose={() => setDraft(null)} maxWidth="max-w-xl" label="Coupon form">
        {draft && (
          <div className="p-6">
            <h3 className="font-display text-lg font-semibold">{draft.id ? "Edit coupon" : "New coupon"}</h3>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Code *" hint="Uppercase letters & numbers.">
                <input
                  className="input font-mono uppercase"
                  value={draft.code ?? ""}
                  onChange={(e) => setDraft((d) => ({ ...d!, code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, "") }))}
                  placeholder="SUMMER25"
                />
              </Field>
              <Field label="Type">
                <select
                  className="input cursor-pointer"
                  value={draft.type}
                  onChange={(e) => setDraft((d) => ({ ...d!, type: e.target.value as "percent" | "fixed" }))}
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="fixed">Fixed amount ($)</option>
                </select>
              </Field>
              <Field label={draft.type === "percent" ? "Percent off *" : "Amount off (USD) *"}>
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={draft.type === "percent" ? 100 : undefined}
                  value={draft.value ?? ""}
                  onChange={(e) => setDraft((d) => ({ ...d!, value: Number(e.target.value) }))}
                />
              </Field>
              <Field label="Minimum order (USD)" hint="0 = no minimum">
                <input
                  className="input"
                  type="number"
                  min={0}
                  value={String((draft.minSubtotalCents ?? 0) / 100)}
                  onChange={(e) => setDraft((d) => ({ ...d!, minSubtotalCents: Math.round(Number(e.target.value) * 100) }))}
                />
              </Field>
              <Field label="Starts on">
                <input
                  className="input"
                  type="date"
                  value={toDateInput(draft.startsAt)}
                  onChange={(e) => setDraft((d) => ({ ...d!, startsAt: e.target.value || undefined }))}
                />
              </Field>
              <Field label="Ends on">
                <input
                  className="input"
                  type="date"
                  value={toDateInput(draft.endsAt)}
                  onChange={(e) => setDraft((d) => ({ ...d!, endsAt: e.target.value || undefined }))}
                />
              </Field>
              <Field label="Usage limit" hint="Blank = unlimited">
                <input
                  className="input"
                  type="number"
                  min={1}
                  value={draft.usageLimit ?? ""}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d!, usageLimit: e.target.value ? Number(e.target.value) : null }))
                  }
                />
              </Field>
              <Field label="Description">
                <input
                  className="input"
                  value={draft.description ?? ""}
                  onChange={(e) => setDraft((d) => ({ ...d!, description: e.target.value }))}
                  placeholder="Shown to customers"
                />
              </Field>
              <div className="sm:col-span-2">
                <label className="flex items-center gap-3 rounded-xl border border-line px-4 py-3">
                  <Toggle
                    checked={draft.isActive ?? true}
                    onChange={(v) => setDraft((d) => ({ ...d!, isActive: v }))}
                    label="Active"
                  />
                  <span className="text-sm font-semibold">
                    {draft.isActive ? "Active — customers can use this code" : "Paused"}
                  </span>
                </label>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setDraft(null)} className="btn-ghost px-5 py-2.5">
                <X size={14} /> Cancel
              </button>
              <button onClick={save} disabled={saving} className="btn-gold px-6 py-2.5">
                {saving ? <LoaderCircle size={14} className="animate-spin" /> : null}
                {draft.id ? "Save changes" : "Create coupon"}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title={`Delete ${deleteTarget?.code}?`}
        message="Customers will no longer be able to apply this code. Existing orders are unaffected."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={remove}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
