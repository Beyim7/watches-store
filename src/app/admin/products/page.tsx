"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Search, Trash2, LoaderCircle, Eye, EyeOff, PackageSearch } from "lucide-react";
import { toast } from "sonner";
import { formatPrice } from "@/lib/format";
import { Badge, ConfirmDialog, EmptyState, Pagination } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { cn } from "@/lib/utils";
import type { ProductDTO } from "@/lib/products";

type Category = { slug: string; name: string; count: number };

export default function AdminProductsPage() {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<{ items: ProductDTO[]; total: number; page: number; pages: number }>({
    items: [],
    total: 0,
    page: 1,
    pages: 1,
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<ProductDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q) sp.set("q", q);
      if (category) sp.set("category", category);
      if (status === "active") sp.set("status", "active");
      sp.set("page", String(page));
      sp.set("limit", "12");
      const res = await fetch(`/api/admin/products?${sp}`);
      const data = await res.json();
      setResult({ items: data.items ?? [], total: data.total ?? 0, page: data.page ?? 1, pages: data.pages ?? 1 });
    } finally {
      setLoading(false);
    }
  }, [q, category, page]);

  useEffect(() => {
    const t = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  useEffect(() => {
    fetch("/api/products?limit=1")
      .then((r) => (r.ok ? r.json() : null))
      .then(() => undefined)
      .catch(() => undefined);
    // categories for filter
    fetch("/api/categories")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items?: Category[] }) => setCategories(data.items ?? []))
      .catch(() => undefined);
  }, []);

  const remove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/products/${deleteTarget.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not delete");
      toast.success(data.softDeleted ? "Product deactivated (it appears in past orders)" : "Product deleted");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setDeleting(false);
    }
  };

  const toggleActive = async (p: ProductDTO) => {
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !p.isActive }),
      });
      if (!res.ok) throw new Error();
      toast.success(p.isActive ? `${p.name} deactivated` : `${p.name} activated`);
      load();
    } catch {
      toast.error("Could not update product");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Inventory</p>
          <h1 className="mt-1.5 font-display text-2xl font-semibold sm:text-3xl">Products</h1>
          <p className="mt-1 text-sm text-muted">{result.total} product{result.total === 1 ? "" : "s"}</p>
        </div>
        <Link href="/admin/products/new" className="btn-gold px-5 py-3 text-xs">
          <Plus size={15} /> Add product
        </Link>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-56 flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="Search by name, brand or slug…"
            className="input pl-10"
          />
        </div>
        <select
          value={category}
          onChange={(e) => { setCategory(e.target.value); setPage(1); }}
          className="input w-auto cursor-pointer"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="input w-auto cursor-pointer"
        >
          <option value="">All statuses</option>
          <option value="active">Active only</option>
        </select>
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
              title="No products found"
              description="Adjust your filters or add your first timepiece."
              action={
                <Link href="/admin/products/new" className="btn-gold">
                  Add product
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b border-line bg-elev text-left text-[11px] uppercase tracking-wider text-muted">
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-5 py-3.5">Categories</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Stock</th>
                  <th className="px-5 py-3.5">Flags</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className={cn(loading && "opacity-60")}>
                {result.items.map((p) => (
                  <tr key={p.id} className="border-b border-line/70 transition hover:bg-elev/50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="h-12 w-11 shrink-0 overflow-hidden rounded-lg bg-elev">
                          {p.images[0] && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                          )}
                        </span>
                        <span className="min-w-0">
                          <Link href={`/admin/products/${p.id}`} className="block truncate font-medium hover:text-gold">
                            {p.name}
                          </Link>
                          <span className="block text-xs text-muted">
                            {p.brand} · /{p.slug}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex max-w-44 flex-wrap gap-1">
                        {p.categories.slice(0, 3).map((c) => (
                          <Badge key={c.id} className="normal-case">{c.name}</Badge>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="block font-semibold">{formatPrice(p.priceCents)}</span>
                      {p.compareAtCents && p.compareAtCents > p.priceCents && (
                        <span className="block text-xs text-muted line-through">
                          {formatPrice(p.compareAtCents)}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-xs font-bold",
                          p.stock === 0
                            ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400"
                            : p.stock <= p.lowStockThreshold
                              ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400"
                              : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                        )}
                      >
                        {p.stock} units
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {p.isFeatured && <Badge tone="gold">Featured</Badge>}
                        {p.isNew && <Badge tone="info">New</Badge>}
                        {p.isBest && <Badge tone="success">Best</Badge>}
                        {!p.isActive && <Badge tone="danger">Inactive</Badge>}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => toggleActive(p)}
                          title={p.isActive ? "Deactivate" : "Activate"}
                          className="rounded-lg border border-line p-2 text-muted transition hover:border-gold hover:text-gold"
                        >
                          {p.isActive ? <Eye size={14} /> : <EyeOff size={14} />}
                        </button>
                        <Link
                          href={`/admin/products/${p.id}`}
                          className="rounded-lg border border-line p-2 text-muted transition hover:border-gold hover:text-gold"
                          title="Edit"
                        >
                          <Pencil size={14} />
                        </Link>
                        <button
                          onClick={() => setDeleteTarget(p)}
                          className="rounded-lg border border-line p-2 text-muted transition hover:border-red-400 hover:text-red-500"
                          title="Delete"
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

      <Pagination page={result.page} pages={result.pages} onChange={setPage} />

      <ConfirmDialog
        open={!!deleteTarget}
        title={`Delete ${deleteTarget?.name}?`}
        message={
          deleteTarget
            ? deleteTarget.categories.length > 0 && result.items.some((x) => x.id === deleteTarget.id)
              ? "If this product appears in past orders it will be deactivated instead of deleted, preserving order history."
              : "This action cannot be undone."
            : ""
        }
        confirmLabel="Delete product"
        destructive
        loading={deleting}
        onConfirm={remove}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Floating add button (mobile) */}
      <Link
        href="/admin/products/new"
        className="fixed bottom-6 right-6 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-gold text-white shadow-lift transition hover:scale-110 sm:hidden"
        aria-label="Add product"
      >
        <PackageSearch size={20} />
        <Plus size={12} className="absolute -right-0.5 -top-0.5 rounded-full bg-ink p-0.5 text-white" />
      </Link>
    </div>
  );
}
