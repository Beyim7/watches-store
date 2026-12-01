"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { History } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/motion";
import type { ProductDTO } from "@/lib/products";

const KEY = "ws_recent_v1";

export function recordView(slug: string) {
  try {
    const raw = localStorage.getItem(KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    const next = [slug, ...list.filter((s) => s !== slug)].slice(0, 8);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

export function RecentlyViewed({ excludeSlug }: { excludeSlug?: string }) {
  const [items, setItems] = useState<ProductDTO[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      const slugs: string[] = raw ? JSON.parse(raw) : [];
      const filtered = slugs.filter((s) => s !== excludeSlug).slice(0, 4);
      if (!filtered.length) {
        setReady(true);
        return;
      }
      fetch(`/api/products?ids=${filtered.join(",")}&limit=4`)
        .then((r) => (r.ok ? r.json() : { items: [] }))
        .then((data: { items?: ProductDTO[] }) => setItems(data.items ?? []))
        .catch(() => undefined)
        .finally(() => setReady(true));
    } catch {
      setReady(true);
    }
  }, [excludeSlug]);

  if (!ready || items.length === 0) return null;

  return (
    <section className="container-x mt-20">
      <Reveal className="mb-7 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <History size={13} /> Pick up where you left off
          </p>
          <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">Recently viewed</h2>
        </div>
        <Link href="/shop" className="text-sm font-semibold text-gold transition hover:text-gold-dark">
          Browse all →
        </Link>
      </Reveal>
      <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} compact />
        ))}
      </div>
    </section>
  );
}
