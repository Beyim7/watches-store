"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { Modal, Stars, Badge } from "@/components/ui";
import { useCart } from "@/components/cart";
import { formatPrice } from "@/lib/format";
import type { ProductDTO } from "@/lib/products";

type DetailResponse = {
  product: ProductDTO;
  reviews: { id: number; rating: number; title: string; body: string; createdAt: string; author: string }[];
};

export function QuickView({
  product,
  open,
  onClose,
}: {
  product: ProductDTO;
  open: boolean;
  onClose: () => void;
}) {
  const { add } = useCart();
  const [detail, setDetail] = useState<DetailResponse | null>(null);
  const [color, setColor] = useState(product.colors[0]?.name);
  const [size, setSize] = useState(product.sizes[0]);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!open) return;
    setColor(product.colors[0]?.name);
    setSize(product.sizes[0]);
    setQty(1);
    setAdded(false);
    setDetail(null);
    let cancelled = false;
    fetch(`/api/products/${product.slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: DetailResponse | null) => {
        if (!cancelled && data) setDetail(data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [open, product]);

  const image = product.images[0] ?? "/products/p-01.jpg";
  const out = product.stock <= 0;
  const reviews = detail?.reviews ?? [];

  const avg = useMemo(() => {
    if (!reviews.length) return product.rating;
    return reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  }, [reviews, product.rating]);

  const addToBag = () => {
    if (out) return;
    add(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        brand: product.brand,
        priceCents: product.priceCents,
        compareAtCents: product.compareAtCents,
        image,
        stock: product.stock,
        color,
        size,
      },
      qty
    );
    setAdded(true);
    setTimeout(onClose, 700);
  };

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-3xl" label={`Quick view: ${product.name}`}>
      <div className="grid gap-0 sm:grid-cols-2">
        <div className="relative aspect-square overflow-hidden rounded-t-2xl bg-elev sm:rounded-l-2xl sm:rounded-tr-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt={product.name} className="h-full w-full object-cover" />
          {product.discountPercent > 0 && (
            <div className="absolute left-3 top-3">
              <Badge tone="dark">−{product.discountPercent}%</Badge>
            </div>
          )}
        </div>

        <div className="flex flex-col p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
            {product.brand}
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-semibold leading-tight">{product.name}</h2>

          <div className="mt-2.5 flex items-center gap-2">
            <Stars rating={avg} size={14} />
            <span className="text-xs text-muted">
              {product.reviewCount > 0 ? `${product.reviewCount} reviews` : "No reviews yet"}
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-2xl font-semibold">{formatPrice(product.priceCents)}</span>
            {product.compareAtCents && product.compareAtCents > product.priceCents && (
              <span className="text-base text-muted line-through">
                {formatPrice(product.compareAtCents)}
              </span>
            )}
          </div>

          <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-muted">{product.description}</p>

          {product.colors.length > 1 && (
            <div className="mt-4">
              <p className="field-label">Color — {color}</p>
              <div className="flex gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => setColor(c.name)}
                    aria-label={c.name}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      color === c.name ? "border-gold scale-110" : "border-line"
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          )}

          {product.sizes.length > 1 && (
            <div className="mt-4">
              <p className="field-label">Case size — {size}</p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSize(s)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      size === s
                        ? "border-gold bg-gold text-white"
                        : "border-line text-muted hover:border-gold hover:text-gold"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 flex items-center gap-3">
            <div className="flex items-center rounded-full border border-line">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3 py-2 text-muted transition hover:text-fg"
                aria-label="Decrease"
              >
                <Minus size={14} />
              </button>
              <span className="w-7 text-center text-sm font-semibold">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(Math.min(product.stock, 20), q + 1))}
                className="px-3 py-2 text-muted transition hover:text-fg"
                aria-label="Increase"
              >
                <Plus size={14} />
              </button>
            </div>
            <span className={`text-xs font-semibold ${out ? "text-red-500" : "text-emerald-600 dark:text-emerald-400"}`}>
              {out ? "Out of stock" : `${product.stock} available`}
            </span>
          </div>

          <div className="mt-5 space-y-2.5">
            <button onClick={addToBag} disabled={out} className="btn-gold w-full">
              {added ? <><Check size={15} /> Added</> : <><ShoppingBag size={15} /> Add to bag</>}
            </button>
            <Link
              href={`/product/${product.slug}`}
              onClick={onClose}
              className="btn-ghost w-full justify-between"
            >
              Full details <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </Modal>
  );
}
