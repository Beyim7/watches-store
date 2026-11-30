import { getBrands, getPriceRange, getProductColors, getProducts, getWatchTypes } from "@/lib/products";
import db from "@/lib/db";
import { ShopClient } from "@/components/shop-client";
import type { ProductDTO } from "@/lib/products";

export const dynamic = "force-dynamic";

type SP = { [key: string]: string | string[] | undefined };

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;

  const filters = {
    q: first(sp.q),
    brand: first(sp.brand),
    category: first(sp.category),
    gender: first(sp.gender),
    type: first(sp.type),
    color: first(sp.color),
    minPrice: first(sp.minPrice) ? Number(first(sp.minPrice)) : undefined,
    maxPrice: first(sp.maxPrice) ? Number(first(sp.maxPrice)) : undefined,
    inStock: first(sp.inStock) === "1",
    minRating: first(sp.minRating) ? Number(first(sp.minRating)) : undefined,
    sort: (first(sp.sort) as "newest" | "price_asc" | "price_desc" | "best" | "popular" | "rating") || "newest",
    page: first(sp.page) ? Number(first(sp.page)) : 1,
    limit: 12,
    flag: (first(sp.flag) as "featured" | "new" | "best" | undefined) || undefined,
    activeOnly: true,
  };

  const initial = getProducts(filters);

  const categories = db
    .prepare(
      `SELECT c.id, c.slug, c.name,
         (SELECT COUNT(*) FROM product_categories pc JOIN products p ON p.id = pc.product_id AND p.is_active = 1
           WHERE pc.category_id = c.id) AS product_count
       FROM categories c WHERE c.is_active = 1 ORDER BY c.sort_order ASC`
    )
    .all() as { id: number; slug: string; name: string; product_count: number }[];

  const meta = {
    brands: getBrands(),
    types: getWatchTypes(),
    colors: getProductColors(),
    priceRange: getPriceRange(),
    categories: categories.map((c) => ({ slug: c.slug, name: c.name, count: c.product_count })),
    flags: [
      { key: "featured", label: "Featured" },
      { key: "new", label: "New arrivals" },
      { key: "best", label: "Best sellers" },
    ] as const,
  };

  return (
    <ShopClient
      initial={initial as { items: ProductDTO[]; total: number; page: number; pages: number }}
      meta={meta}
      initialFilters={filters}
    />
  );
}
