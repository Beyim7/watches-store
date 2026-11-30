"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Scale, X, LoaderCircle, ShoppingBag, Heart } from "lucide-react";
import { toast } from "sonner";
import { formatPrice } from "@/lib/format";
import { Stars, EmptyState } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { useCart } from "@/components/cart";
import { useWishlist } from "@/components/wishlist";
import type { ProductDTO } from "@/lib/products";

const KEY = "ws_compare_v1";

function readCompare(): number[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as number[]) : [];
  } catch {
    return [];
  }
}

export default function ComparePage() {
  const [items, setItems] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const { add } = useCart();
  const { toggle } = useWishlist();

  useEffect(() => {
    const ids = readCompare();
    if (!ids.length) {
      setLoading(false);
      return;
    }
    fetch(`/api/products?ids=${ids.join(",")}&limit=8`)
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items?: ProductDTO[] }) => {
        const map = new Map((data.items ?? []).map((p) => [p.id, p]));
        setItems(ids.map((id) => map.get(id)).filter(Boolean) as ProductDTO[]);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const remove = (id: number) => {
    setItems((prev) => {
      const next = prev.filter((p) => p.id !== id);
      try {
        localStorage.setItem(KEY, JSON.stringify(next.map((p) => p.id)));
      } catch {
        /* ignore */
      }
      return next;
    });
    toast.info("Removed from comparison");
  };

  const clearAll = () => {
    setItems([]);
    try {
      localStorage.setItem(KEY, "[]");
    } catch {
      /* ignore */
    }
  };

  const rows: { label: string; get: (p: ProductDTO) => React.ReactNode }[] = [
    { label: "Price", get: (p) => <span className="font-semibold">{formatPrice(p.priceCents)}</span> },
    { label: "Original price", get: (p) => (p.compareAtCents ? formatPrice(p.compareAtCents) : "—") },
    { label: "Discount", get: (p) => (p.discountPercent > 0 ? `${p.discountPercent}% off` : "—") },
    { label: "Rating", get: (p) => <span className="flex items-center gap-1.5"><Stars rating={p.rating} size={13} /> {p.rating.toFixed(1)}</span> },
    { label: "Reviews", get: (p) => p.reviewCount },
    { label: "Brand", get: (p) => p.brand },
    { label: "Category", get: (p) => p.categories.map((c) => c.name).join(", ") || "—" },
    { label: "Gender", get: (p) => <span className="capitalize">{p.gender}</span> },
    { label: "Type", get: (p) => <span className="capitalize">{p.watchType}</span> },
    { label: "Case sizes", get: (p) => p.sizes.join(", ") || "—" },
    { label: "Colors", get: (p) => p.colors.map((c) => c.name).join(", ") || "—" },
    { label: "Stock", get: (p) => (p.stock > 0 ? `${p.stock} available` : "Out of stock") },
    ...Array.from(
      new Set(items.flatMap((p) => p.specs.map((s) => s.key)))
    ).map((key) => ({
      label: key,
      get: (p: ProductDTO) => p.specs.find((s) => s.key === key)?.value ?? "—",
    })),
  ];

  if (loading) {
    return (
      <div className="container-x flex justify-center py-24 text-gold">
        <LoaderCircle size={22} className="animate-spin" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-x py-16">
        <EmptyState
          icon={<Scale size={24} />}
          title="Nothing to compare yet"
          description="Open a product and use “Compare” to line up to 4 timepieces side by side."
          action={
            <Link href="/shop" className="btn-gold">
              Browse watches
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="container-x py-10 sm:py-14">
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Side by side</p>
          <h1 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">Compare timepieces</h1>
          <p className="mt-1.5 text-sm text-muted">{items.length} of 4 slots used</p>
        </div>
        <button onClick={clearAll} className="text-xs font-semibold uppercase tracking-wider text-muted hover:text-red-500">
          Clear all
        </button>
      </Reveal>

      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[640px] border-separate border-spacing-0">
          <thead>
            <tr>
              <th className="w-40 border-b border-line p-3 text-left" />
              {items.map((p) => (
                <th key={p.id} className="border-b border-line p-3 align-top">
                  <div className="relative">
                    <button
                      onClick={() => remove(p.id)}
                      className="absolute -right-1 -top-1 z-10 rounded-full bg-bg p-1.5 text-muted shadow-card transition hover:text-red-500"
                      aria-label={`Remove ${p.name}`}
                    >
                      <X size={14} />
                    </button>
                    <Link href={`/product/${p.slug}`} className="block">
                      <span className="block aspect-[4/5] overflow-hidden rounded-xl bg-elev">
                        {p.images[0] && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover transition hover:scale-105" />
                        )}
                      </span>
                      <span className="mt-2.5 block text-[11px] font-semibold uppercase tracking-wider text-muted">
                        {p.brand}
                      </span>
                      <span className="block text-sm font-medium">{p.name}</span>
                    </Link>
                    <div className="mt-3 flex gap-1.5">
                      <button
                        onClick={() => {
                          if (p.stock <= 0) return toast.info("Out of stock");
                          add({
                            productId: p.id,
                            slug: p.slug,
                            name: p.name,
                            brand: p.brand,
                            priceCents: p.priceCents,
                            compareAtCents: p.compareAtCents,
                            image: p.images[0] ?? "",
                            stock: p.stock,
                            color: p.colors[0]?.name,
                            size: p.sizes[0],
                          });
                        }}
                        className="btn-dark flex-1 px-2 py-2 text-[11px]"
                      >
                        <ShoppingBag size={12} /> Add
                      </button>
                      <button
                        onClick={() => toggle(p.id, p.name)}
                        className="rounded-full border border-line px-2.5 text-muted transition hover:border-gold hover:text-gold"
                        aria-label="Add to wishlist"
                      >
                        <Heart size={13} />
                      </button>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr key={row.label + idx} className={idx % 2 === 0 ? "bg-elev/60" : ""}>
                <td className="border-b border-line p-3 text-left text-xs font-bold uppercase tracking-wider text-muted">
                  {row.label}
                </td>
                {items.map((p) => (
                  <td key={p.id} className="border-b border-line p-3 text-sm">
                    {row.get(p)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
