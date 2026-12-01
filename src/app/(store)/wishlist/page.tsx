"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, LoaderCircle } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { EmptyState } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { useWishlist } from "@/components/wishlist";
import type { ProductDTO } from "@/lib/products";

export default function WishlistPage() {
  const { ready } = useWishlist();
  const [items, setItems] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready) return;
    fetch("/api/account/wishlist")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items?: ProductDTO[] }) => setItems(data.items ?? []))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [ready]);

  return (
    <div className="container-x py-10 sm:py-14">
      <Reveal>
        <p className="eyebrow">Saved for later</p>
        <h1 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">Your wishlist</h1>
        <p className="mt-1.5 text-sm text-muted">
          {loading ? "Loading…" : `${items.length} timepiece${items.length === 1 ? "" : "s"} saved`}
        </p>
      </Reveal>

      <div className="mt-9">
        {loading ? (
          <div className="flex justify-center py-20 text-gold">
            <LoaderCircle size={22} className="animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Heart size={24} />}
            title="Your wishlist is empty"
            description="Tap the heart on any timepiece to save it here for later."
            action={
              <Link href="/shop" className="btn-gold">
                Discover watches
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {items.map((p, i) => (
              <Reveal key={p.id} delay={(i % 4) * 0.06}>
                <ProductCard product={p} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
