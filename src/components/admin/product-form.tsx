"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, LoaderCircle, Plus, Save, Trash2, X, Star } from "lucide-react";
import { toast } from "sonner";
import { Field, Badge } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { ProductDTO } from "@/lib/products";

type Category = { id: number; slug: string; name: string; count?: number };

type FormState = {
  name: string;
  brand: string;
  description: string;
  gender: "men" | "women" | "unisex";
  watchType: string;
  price: string;
  compareAt: string;
  stock: string;
  lowStockThreshold: string;
  colors: { name: string; hex: string }[];
  sizes: string[];
  specs: { key: string; value: string }[];
  images: string[];
  categoryIds: number[];
  isFeatured: boolean;
  isNew: boolean;
  isBest: boolean;
  isActive: boolean;
};

const EMPTY: FormState = {
  name: "",
  brand: "",
  description: "",
  gender: "unisex",
  watchType: "classic",
  price: "",
  compareAt: "",
  stock: "10",
  lowStockThreshold: "5",
  colors: [],
  sizes: [],
  specs: [],
  images: [],
  categoryIds: [],
  isFeatured: false,
  isNew: true,
  isBest: false,
  isActive: true,
};

function fromProduct(p: ProductDTO): FormState {
  return {
    name: p.name,
    brand: p.brand,
    description: p.description,
    gender: p.gender,
    watchType: p.watchType,
    price: (p.priceCents / 100).toFixed(2),
    compareAt: p.compareAtCents ? (p.compareAtCents / 100).toFixed(2) : "",
    stock: String(p.stock),
    lowStockThreshold: String(p.lowStockThreshold),
    colors: p.colors,
    sizes: p.sizes,
    specs: p.specs,
    images: p.images,
    categoryIds: p.categories.map((c) => c.id),
    isFeatured: p.isFeatured,
    isNew: p.isNew,
    isBest: p.isBest,
    isActive: p.isActive,
  };
}

export function ProductForm({ product }: { product?: ProductDTO }) {
  const router = useRouter();
  const editing = !!product;
  const [form, setForm] = useState<FormState>(product ? fromProduct(product) : EMPTY);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [sizeDraft, setSizeDraft] = useState("");
  const [urlDraft, setUrlDraft] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const uploadFiles = async (files: FileList) => {
    if (!files.length) return;
    setUploading(true);
    try {
      const fd = new FormData();
      for (const f of Array.from(files)) fd.append("files", f);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      set("images", [...form.images, ...data.urls]);
      toast.success(`${data.urls.length} image${data.urls.length > 1 ? "s" : ""} uploaded`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceCents = Math.round(Number(form.price) * 100);
    const compareCents = form.compareAt ? Math.round(Number(form.compareAt) * 100) : null;

    if (!form.name.trim() || form.name.trim().length < 2) return toast.error("Enter a product name");
    if (!form.brand.trim()) return toast.error("Enter a brand");
    if (!Number.isFinite(priceCents) || priceCents <= 0) return toast.error("Enter a valid price");
    if (compareCents && compareCents <= priceCents) return toast.error("Compare-at price must be higher than price");
    if (form.images.length === 0) return toast.error("Add at least one product image");
    if (form.categoryIds.length === 0) return toast.error("Select at least one category");
    if (form.description.trim().length < 10) return toast.error("Description must be at least 10 characters");

    setSaving(true);
    try {
      const payload = {
        ...form,
        priceCents,
        compareAtCents: compareCents,
        stock: Number(form.stock) || 0,
        lowStockThreshold: Number(form.lowStockThreshold) || 0,
      };
      const res = await fetch(editing ? `/api/admin/products/${product!.id}` : "/api/admin/products", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save product");
      toast.success(editing ? "Product updated" : "Product created");
      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[1fr_360px]">
      {/* Main column */}
      <div className="space-y-6">
        {/* Basics */}
        <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold">Basics</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Product name *" className="sm:col-span-2">
              <input className="input" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Abyss Diver 42" required />
            </Field>
            <Field label="Brand *">
              <input className="input" value={form.brand} onChange={(e) => set("brand", e.target.value)} placeholder="Meridian" required list="brand-list" />
              <datalist id="brand-list">
                {["Nocturne", "Meridian", "Cadence", "Lumière", "Halo", "Éclat", "Orion", "Titan", "Aether"].map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </Field>
            <Field label="Watch type">
              <input className="input" value={form.watchType} onChange={(e) => set("watchType", e.target.value)} placeholder="diver, chronograph, dress…" />
            </Field>
            <Field label="Gender">
              <select className="input cursor-pointer" value={form.gender} onChange={(e) => set("gender", e.target.value as FormState["gender"])}>
                <option value="unisex">Unisex</option>
                <option value="men">Men</option>
                <option value="women">Women</option>
              </select>
            </Field>
            <Field label="Description *" hint="Shown on the product page.">
              <textarea
                className="input resize-none"
                rows={4}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Describe the piece — movement, materials, character…"
                required
              />
            </Field>
          </div>
        </section>

        {/* Pricing & stock */}
        <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold">Pricing &amp; inventory</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Price (USD) *">
              <input className="input" inputMode="decimal" value={form.price} onChange={(e) => set("price", e.target.value)} placeholder="489.00" required />
            </Field>
            <Field label="Compare-at price" hint="Shows the strikethrough & discount.">
              <input className="input" inputMode="decimal" value={form.compareAt} onChange={(e) => set("compareAt", e.target.value)} placeholder="650.00" />
            </Field>
            <Field label="Stock quantity *">
              <input className="input" type="number" min={0} value={form.stock} onChange={(e) => set("stock", e.target.value)} required />
            </Field>
            <Field label="Low-stock threshold" hint="Triggers an alert below this.">
              <input className="input" type="number" min={0} value={form.lowStockThreshold} onChange={(e) => set("lowStockThreshold", e.target.value)} />
            </Field>
          </div>
        </section>

        {/* Images */}
        <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Images *</h2>
            <span className="text-xs text-muted">{form.images.length}/8</span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {form.images.map((url, i) => (
              <div key={url + i} className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-elev">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="h-full w-full object-cover" />
                {i === 0 && (
                  <span className="absolute left-1.5 top-1.5">
                    <Badge tone="gold">Primary</Badge>
                  </span>
                )}
                <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/50 opacity-0 transition group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => set("images", form.images.filter((_, idx) => idx !== i))}
                    className="rounded-full bg-white p-2 text-black transition hover:bg-red-500 hover:text-white"
                    aria-label="Remove image"
                  >
                    <Trash2 size={14} />
                  </button>
                  {i > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...form.images];
                        [next[0], next[i]] = [next[i]!, next[0]!];
                        set("images", next);
                      }}
                      className="rounded-full bg-white p-2 text-black transition hover:bg-gold hover:text-white"
                      aria-label="Make primary"
                    >
                      <Star size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line text-muted transition hover:border-gold hover:text-gold"
            >
              {uploading ? <LoaderCircle size={20} className="animate-spin" /> : <ImagePlus size={20} />}
              <span className="text-[11px] font-semibold">{uploading ? "Uploading…" : "Upload"}</span>
            </button>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
            multiple
            className="hidden"
            onChange={(e) => e.target.files && uploadFiles(e.target.files)}
          />

          <div className="mt-4 flex gap-2">
            <input
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder="…or paste an image URL"
              className="input flex-1"
            />
            <button
              type="button"
              onClick={() => {
                if (!urlDraft.trim()) return;
                set("images", [...form.images, urlDraft.trim()]);
                setUrlDraft("");
              }}
              className="btn-ghost px-4"
            >
              <Plus size={14} /> Add
            </button>
          </div>
        </section>

        {/* Attributes */}
        <section className="rounded-2xl border border-line bg-card p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold">Attributes</h2>

          {/* Colors */}
          <div className="mt-5">
            <p className="field-label">Colors</p>
            <div className="space-y-2">
              {form.colors.map((c, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="color"
                    value={c.hex}
                    onChange={(e) => {
                      const next = [...form.colors];
                      next[i] = { ...c, hex: e.target.value };
                      set("colors", next);
                    }}
                    className="h-10 w-12 cursor-pointer rounded border border-line bg-bg p-1"
                    aria-label="Color hex"
                  />
                  <input
                    value={c.name}
                    onChange={(e) => {
                      const next = [...form.colors];
                      next[i] = { ...c, name: e.target.value };
                      set("colors", next);
                    }}
                    placeholder="Color name"
                    className="input flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => set("colors", form.colors.filter((_, idx) => idx !== i))}
                    className="rounded-lg border border-line p-2.5 text-muted hover:text-red-500"
                    aria-label="Remove color"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => set("colors", [...form.colors, { name: "", hex: "#1a1a1c" }])}
              className="mt-2.5 text-xs font-semibold text-gold hover:underline"
            >
              + Add color
            </button>
          </div>

          {/* Sizes */}
          <div className="mt-6">
            <p className="field-label">Case sizes</p>
            <div className="flex flex-wrap gap-2">
              {form.sizes.map((s, i) => (
                <span key={s + i} className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-semibold">
                  {s}
                  <button type="button" onClick={() => set("sizes", form.sizes.filter((_, idx) => idx !== i))} className="text-muted hover:text-red-500" aria-label={`Remove ${s}`}>
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-2.5 flex gap-2">
              <input
                value={sizeDraft}
                onChange={(e) => setSizeDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (sizeDraft.trim() && !form.sizes.includes(sizeDraft.trim())) set("sizes", [...form.sizes, sizeDraft.trim()]);
                    setSizeDraft("");
                  }
                }}
                placeholder="e.g. 42mm — press Enter"
                className="input max-w-64"
              />
              <button
                type="button"
                onClick={() => {
                  if (sizeDraft.trim() && !form.sizes.includes(sizeDraft.trim())) set("sizes", [...form.sizes, sizeDraft.trim()]);
                  setSizeDraft("");
                }}
                className="btn-ghost px-4"
              >
                Add
              </button>
            </div>
          </div>

          {/* Specs */}
          <div className="mt-6">
            <p className="field-label">Specifications</p>
            <div className="space-y-2">
              {form.specs.map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    value={s.key}
                    onChange={(e) => {
                      const next = [...form.specs];
                      next[i] = { ...s, key: e.target.value };
                      set("specs", next);
                    }}
                    placeholder="Label (e.g. Movement)"
                    className="input flex-1"
                  />
                  <input
                    value={s.value}
                    onChange={(e) => {
                      const next = [...form.specs];
                      next[i] = { ...s, value: e.target.value };
                      set("specs", next);
                    }}
                    placeholder="Value"
                    className="input flex-[1.4]"
                  />
                  <button
                    type="button"
                    onClick={() => set("specs", form.specs.filter((_, idx) => idx !== i))}
                    className="rounded-lg border border-line p-2.5 text-muted hover:text-red-500"
                    aria-label="Remove spec"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => set("specs", [...form.specs, { key: "", value: "" }])}
              className="mt-2.5 text-xs font-semibold text-gold hover:underline"
            >
              + Add specification
            </button>
          </div>
        </section>
      </div>

      {/* Side column */}
      <div className="space-y-6">
        <section className="rounded-2xl border border-line bg-card p-5">
          <h2 className="font-display text-lg font-semibold">Publish</h2>
          <div className="mt-4 space-y-3">
            <ToggleRow label="Active in store" hint="Visible to customers" checked={form.isActive} onChange={(v) => set("isActive", v)} />
            <ToggleRow label="Featured" hint="Homepage featured rail" checked={form.isFeatured} onChange={(v) => set("isFeatured", v)} />
            <ToggleRow label="New arrival" hint="Badge + New arrivals" checked={form.isNew} onChange={(v) => set("isNew", v)} />
            <ToggleRow label="Best seller" hint="Badge + Best selling" checked={form.isBest} onChange={(v) => set("isBest", v)} />
          </div>
          <button type="submit" disabled={saving} className="btn-gold mt-5 w-full py-3.5">
            {saving ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}
            {editing ? "Save changes" : "Create product"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/admin/products")}
            className="btn-ghost mt-2.5 w-full"
          >
            Cancel
          </button>
        </section>

        <section className="rounded-2xl border border-line bg-card p-5">
          <h2 className="font-display text-lg font-semibold">Categories *</h2>
          <p className="mt-1 text-xs text-muted">Pick at least one. Used for shop filters.</p>
          <div className="mt-4 space-y-1.5">
            <CategoryList form={form} set={set} />
          </div>
        </section>
      </div>
    </form>
  );
}

function CategoryList({
  form,
  set,
}: {
  form: FormState;
  set: <K extends keyof FormState>(k: K, v: FormState[K]) => void;
}) {
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items?: Category[] }) => setCategories(data.items ?? []))
      .catch(() => undefined);
  }, []);

  return (
    <>
      {categories.length === 0 && <p className="text-sm text-muted">Loading categories…</p>}
      {categories.map((c) => {
        const checked = form.categoryIds.includes(c.id);
        return (
          <label
            key={c.id}
            className={cn(
              "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm transition",
              checked ? "border-gold bg-gold-soft dark:bg-gold/10" : "border-line hover:border-gold/50"
            )}
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={() =>
                set(
                  "categoryIds",
                  checked ? form.categoryIds.filter((id) => id !== c.id) : [...form.categoryIds, c.id]
                )
              }
              className="h-4 w-4 rounded accent-[#b08d57]"
            />
            <span className="flex-1 font-medium">{c.name}</span>
            <span className="text-xs text-muted">{c.count}</span>
          </label>
        );
      })}
    </>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line px-3.5 py-3 transition hover:border-gold/50">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 rounded accent-[#b08d57]"
      />
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-[11px] text-muted">{hint}</span>
      </span>
    </label>
  );
}
