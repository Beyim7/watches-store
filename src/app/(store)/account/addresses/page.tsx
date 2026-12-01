"use client";

import { useCallback, useEffect, useState } from "react";
import { LoaderCircle, MapPin, Plus, Pencil, Trash2, Check } from "lucide-react";
import { toast } from "sonner";
import { Field, Modal, ConfirmDialog, Badge } from "@/components/ui";
import { Reveal } from "@/components/motion";

type Address = {
  id: number;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
};

const EMPTY: Omit<Address, "id" | "isDefault"> = {
  label: "Home",
  fullName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  postalCode: "",
  country: "Pakistan",
};

export default function AddressesPage() {
  const [items, setItems] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Address> | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    fetch("/api/account/addresses")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items?: Address[] }) => setItems(data.items ?? []))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const isNew = !editing.id;
      const res = await fetch(isNew ? "/api/account/addresses" : `/api/account/addresses/${editing.id}`, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save address");
      toast.success(isNew ? "Address added" : "Address updated");
      setEditing(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/account/addresses/${deleteId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not delete");
      toast.success("Address removed");
      setDeleteId(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setDeleting(false);
    }
  };

  const makeDefault = async (a: Address) => {
    try {
      const res = await fetch(`/api/account/addresses/${a.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDefault: true }),
      });
      if (!res.ok) throw new Error();
      toast.success("Default address updated");
      load();
    } catch {
      toast.error("Could not update default address");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20 text-gold">
        <LoaderCircle size={22} className="animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold">Delivery addresses</h2>
        <button onClick={() => setEditing({ ...EMPTY })} className="btn-gold px-5 py-2.5 text-xs">
          <Plus size={14} /> Add address
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line px-6 py-14 text-center">
          <MapPin size={26} className="mx-auto text-gold" />
          <p className="mt-3 font-medium">No saved addresses</p>
          <p className="mt-1 text-sm text-muted">Add one to speed through checkout.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((a, i) => (
            <Reveal key={a.id} delay={i * 0.05}>
              <div className="flex h-full flex-col rounded-2xl border border-line bg-card p-5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{a.label}</span>
                  {a.isDefault && <Badge tone="gold">Default</Badge>}
                </div>
                <p className="mt-2 text-sm font-medium">{a.fullName}</p>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-muted">
                  {a.line1}
                  {a.line2 ? `, ${a.line2}` : ""}
                  <br />
                  {a.city}
                  {a.postalCode ? ` ${a.postalCode}` : ""}, {a.country}
                  <br />
                  {a.phone}
                </p>
                <div className="mt-4 flex gap-3 border-t border-line pt-3.5 text-xs font-semibold">
                  <button onClick={() => setEditing(a)} className="flex items-center gap-1 text-gold hover:underline">
                    <Pencil size={12} /> Edit
                  </button>
                  {!a.isDefault && (
                    <button onClick={() => makeDefault(a)} className="flex items-center gap-1 text-muted hover:text-fg">
                      <Check size={12} /> Set default
                    </button>
                  )}
                  <button onClick={() => setDeleteId(a.id)} className="ml-auto flex items-center gap-1 text-red-500 hover:underline">
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} maxWidth="max-w-lg" label="Address form">
        {editing && (
          <form onSubmit={save} className="p-6">
            <h3 className="font-display text-lg font-semibold">
              {editing.id ? "Edit address" : "New address"}
            </h3>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Label" className="sm:col-span-2">
                <input className="input" value={editing.label ?? ""} onChange={(e) => setEditing((a) => ({ ...a!, label: e.target.value }))} required />
              </Field>
              <Field label="Full name" className="sm:col-span-2">
                <input className="input" value={editing.fullName ?? ""} onChange={(e) => setEditing((a) => ({ ...a!, fullName: e.target.value }))} required minLength={2} />
              </Field>
              <Field label="Phone" className="sm:col-span-2">
                <input className="input" value={editing.phone ?? ""} onChange={(e) => setEditing((a) => ({ ...a!, phone: e.target.value }))} required minLength={7} />
              </Field>
              <Field label="Street address" className="sm:col-span-2">
                <input className="input" value={editing.line1 ?? ""} onChange={(e) => setEditing((a) => ({ ...a!, line1: e.target.value }))} required minLength={3} />
              </Field>
              <Field label="Apartment / suite" className="sm:col-span-2">
                <input className="input" value={editing.line2 ?? ""} onChange={(e) => setEditing((a) => ({ ...a!, line2: e.target.value }))} />
              </Field>
              <Field label="City">
                <input className="input" value={editing.city ?? ""} onChange={(e) => setEditing((a) => ({ ...a!, city: e.target.value }))} required />
              </Field>
              <Field label="Postal code">
                <input className="input" value={editing.postalCode ?? ""} onChange={(e) => setEditing((a) => ({ ...a!, postalCode: e.target.value }))} />
              </Field>
              <Field label="Country" className="sm:col-span-2">
                <input className="input" value={editing.country ?? ""} onChange={(e) => setEditing((a) => ({ ...a!, country: e.target.value }))} required />
              </Field>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input
                  type="checkbox"
                  checked={!!editing.isDefault}
                  onChange={(e) => setEditing((a) => ({ ...a!, isDefault: e.target.checked }))}
                  className="h-4 w-4 rounded accent-[#b08d57]"
                />
                Set as default address
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setEditing(null)} className="btn-ghost px-5 py-2.5">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-gold px-6 py-2.5">
                {saving && <LoaderCircle size={14} className="animate-spin" />} Save
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        title="Delete address?"
        message="This saved address will be permanently removed."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={remove}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
