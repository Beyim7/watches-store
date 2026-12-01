"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, LoaderCircle } from "lucide-react";
import { ProductForm } from "@/components/admin/product-form";
import type { ProductDTO } from "@/lib/products";

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const [product, setProduct] = useState<ProductDTO | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    params.then(({ id }) =>
      fetch(`/api/admin/products/${id}`)
        .then(async (r) => {
          if (!r.ok) throw new Error((await r.json()).error || "Not found");
          return r.json();
        })
        .then((data: { product: ProductDTO }) => {
          if (!cancelled) setProduct(data.product);
        })
        .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Failed to load"))
    );
    return () => {
      cancelled = true;
    };
  }, [params]);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1 text-xs font-semibold text-muted transition hover:text-gold"
        >
          <ChevronLeft size={14} /> Back to products
        </Link>
        <h1 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">Edit product</h1>
      </div>

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </p>
      )}
      {!product && !error ? (
        <div className="flex justify-center py-24 text-gold">
          <LoaderCircle size={24} className="animate-spin" />
        </div>
      ) : (
        product && <ProductForm product={product} />
      )}
    </div>
  );
}
