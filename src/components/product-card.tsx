"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Heart, ShoppingBag, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/format";
import { Stars, Badge } from "@/components/ui";
import { QuickView } from "@/components/quick-view";
import { useCart } from "@/components/cart";
import { useWishlist } from "@/components/wishlist";
import type { ProductDTO } from "@/lib/products";

export function ProductCard({
  product,
  priority = false,
  compact = false,
}: {
  product: ProductDTO;
  priority?: boolean;
  compact?: boolean;
}) {
  const { add } = useCart();
  const { has, toggle } = useWishlist();
  const [quickOpen, setQuickOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const saved = has(product.id);
  const out = product.stock <= 0;
  const low = !out && product.stock <= product.lowStockThreshold;
  const image = product.images[0] ?? "/products/p-01.jpg";

  const quickAdd = () => {
    if (out) return;
    add({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      priceCents: product.priceCents,
      compareAtCents: product.compareAtCents,
      image,
      stock: product.stock,
      color: product.colors[0]?.name,
      size: product.sizes[0],
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <>
      <article className="group relative flex flex-col">
        {/* Image */}
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-elev">
          <Link
            href={`/product/${product.slug}`}
            className="absolute inset-0"
            aria-label={`View ${product.name}`}
            tabIndex={-1}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image}
              alt={`${product.brand} ${product.name}`}
              loading={priority ? "eager" : "lazy"}
              className="h-full w-full object-cover transition-transform duration-700 ease-elegant group-hover:scale-[1.07]"
            />
          </Link>

          {/* Badges */}
          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {product.isNew && <Badge tone="gold">New</Badge>}
            {product.discountPercent > 0 && <Badge tone="dark">−{product.discountPercent}%</Badge>}
            {out && <Badge tone="danger">Sold out</Badge>}
            {!out && product.stock <= 3 && <Badge tone="warning">Only {product.stock} left</Badge>}
          </div>

          {/* Hover actions */}
          <div className="absolute right-3 top-3 flex flex-col gap-2 opacity-0 transition-all duration-300 group-hover:opacity-100">
            <button
              onClick={(e) => {
                e.preventDefault();
                toggle(product.id, product.name);
              }}
              aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full bg-bg/90 shadow-card backdrop-blur transition hover:scale-110",
                saved ? "text-gold" : "text-fg hover:text-gold"
              )}
            >
              <Heart size={16} fill={saved ? "currentColor" : "none"} />
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                setQuickOpen(true);
              }}
              aria-label="Quick view"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-bg/90 text-fg shadow-card backdrop-blur transition hover:scale-110 hover:text-gold"
            >
              <Eye size={16} />
            </button>
          </div>

          {/* Quick add bar */}
          <div className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-3 opacity-0 transition-all duration-400 ease-elegant group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100">
            <button
              onClick={(e) => {
                e.preventDefault();
                quickAdd();
              }}
              disabled={out}
              className={cn(
                "flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold uppercase tracking-wider shadow-lift transition",
                out
                  ? "cursor-not-allowed bg-stone-400 text-white"
                  : added
                    ? "bg-emerald-600 text-white"
                    : "bg-ink text-white hover:bg-gold dark:bg-white dark:text-ink dark:hover:bg-gold dark:hover:text-white"
              )}
            >
              {out ? "Unavailable" : added ? <><Check size={14} /> Added</> : <><ShoppingBag size={14} /> Add to bag</>}
            </button>
          </div>
        </div>

        {/* Info */}
        <div className={cn("mt-3.5 flex flex-1 flex-col", compact && "mt-2.5")}>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
              {product.brand}
            </p>
            <Stars rating={product.rating} size={11} />
          </div>
          <h3 className={cn("mt-1 font-medium leading-snug", compact ? "text-sm" : "text-[15px]")}>
            <Link href={`/product/${product.slug}`} className="transition hover:text-gold">
              {product.name}
            </Link>
          </h3>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-semibold">{formatPrice(product.priceCents)}</span>
            {product.compareAtCents && product.compareAtCents > product.priceCents && (
              <span className="text-sm text-muted line-through">
                {formatPrice(product.compareAtCents)}
              </span>
            )}
          </div>
          {low && (
            <p className="mt-1 text-xs font-medium text-amber-600 dark:text-amber-400">
              Only {product.stock} in stock
            </p>
          )}
          {!low && !out && (
            <p className="mt-1 text-xs text-muted">
              {product.reviewCount > 0
                ? `${product.reviewCount} review${product.reviewCount > 1 ? "s" : ""}`
                : "Be the first to review"}
            </p>
          )}
        </div>
      </article>

      <QuickView product={product} open={quickOpen} onClose={() => setQuickOpen(false)} />
    </>
  );
}
