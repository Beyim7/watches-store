import db from "./db";
import { discountPercent } from "./format";

export type ProductColor = { name: string; hex: string };
export type ProductSpec = { key: string; value: string };

export type ProductDTO = {
  id: number;
  slug: string;
  name: string;
  brand: string;
  description: string;
  gender: "men" | "women" | "unisex";
  watchType: string;
  priceCents: number;
  compareAtCents: number | null;
  discountPercent: number;
  stock: number;
  lowStockThreshold: number;
  colors: ProductColor[];
  sizes: string[];
  specs: ProductSpec[];
  images: string[];
  rating: number;
  reviewCount: number;
  soldCount: number;
  isFeatured: boolean;
  isNew: boolean;
  isBest: boolean;
  isActive: boolean;
  categories: { id: number; slug: string; name: string }[];
  createdAt: string;
};

/* eslint-disable @typescript-eslint/no-explicit-any */
function parseJson<T>(value: any, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value === "object") return value as T;
  try {
    return JSON.parse(String(value)) as T;
  } catch {
    return fallback;
  }
}

export function mapProduct(row: any): ProductDTO {
  const price = Number(row.price_cents);
  const compareAt = row.compare_at_cents != null ? Number(row.compare_at_cents) : null;
  return {
    id: Number(row.id),
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    description: row.description ?? "",
    gender: row.gender,
    watchType: row.watch_type,
    priceCents: price,
    compareAtCents: compareAt,
    discountPercent: discountPercent(price, compareAt),
    stock: Number(row.stock),
    lowStockThreshold: Number(row.low_stock_threshold ?? 5),
    colors: parseJson<ProductColor[]>(row.colors, []),
    sizes: parseJson<string[]>(row.sizes, []),
    specs: parseJson<ProductSpec[]>(row.specs, []),
    images: parseJson<string[]>(row.images, []),
    rating: Number(row.rating ?? 0),
    reviewCount: Number(row.review_count ?? 0),
    soldCount: Number(row.sold_count ?? 0),
    isFeatured: !!row.is_featured,
    isNew: !!row.is_new,
    isBest: !!row.is_best,
    isActive: !!row.is_active,
    categories: parseJson<{ id: number; slug: string; name: string }[]>(row.categories_json, []),
    createdAt: row.created_at,
  };
}

export type ProductFilters = {
  q?: string;
  brand?: string;
  category?: string;
  gender?: string;
  type?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  minRating?: number;
  sort?: "newest" | "price_asc" | "price_desc" | "best" | "popular" | "rating";
  page?: number;
  limit?: number;
  flag?: "featured" | "new" | "best";
  activeOnly?: boolean;
  ids?: number[];
};

const SELECT_PRODUCT = `
  SELECT p.*,
    (SELECT json_group_array(json_object('id', c.id, 'slug', c.slug, 'name', c.name))
       FROM product_categories pc JOIN categories c ON c.id = pc.category_id
      WHERE pc.product_id = p.id) AS categories_json
  FROM products p
`;

function buildWhere(f: ProductFilters): { sql: string; params: unknown[] } {
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (f.activeOnly !== false) clauses.push("p.is_active = 1");
  if (f.q) {
    clauses.push("(p.name LIKE ? OR p.brand LIKE ? OR p.description LIKE ? OR p.slug LIKE ?)");
    const like = `%${f.q}%`;
    params.push(like, like, like, like);
  }
  if (f.brand) {
    clauses.push("LOWER(p.brand) = LOWER(?)");
    params.push(f.brand);
  }
  if (f.category) {
    clauses.push(
      "EXISTS (SELECT 1 FROM product_categories pc JOIN categories c ON c.id = pc.category_id WHERE pc.product_id = p.id AND c.slug = ?)"
    );
    params.push(f.category);
  }
  if (f.gender) {
    clauses.push("(p.gender = ? OR p.gender = 'unisex')");
    params.push(f.gender);
  }
  if (f.type) {
    clauses.push("p.watch_type = ?");
    params.push(f.type);
  }
  if (f.color) {
    clauses.push("p.colors LIKE ?");
    params.push(`%"name":"${f.color.replace(/"/g, "")}"%`);
  }
  if (typeof f.minPrice === "number") {
    clauses.push("p.price_cents >= ?");
    params.push(f.minPrice);
  }
  if (typeof f.maxPrice === "number") {
    clauses.push("p.price_cents <= ?");
    params.push(f.maxPrice);
  }
  if (f.inStock) clauses.push("p.stock > 0");
  if (typeof f.minRating === "number" && f.minRating > 0) {
    clauses.push("p.rating >= ?");
    params.push(f.minRating);
  }
  if (f.flag === "featured") clauses.push("p.is_featured = 1");
  if (f.flag === "new") clauses.push("p.is_new = 1");
  if (f.flag === "best") clauses.push("p.is_best = 1");
  if (f.ids && f.ids.length) {
    clauses.push(`p.id IN (${f.ids.map(() => "?").join(",")})`);
    params.push(...f.ids);
  }

  return { sql: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "", params };
}

const SORTS: Record<string, string> = {
  newest: "p.created_at DESC, p.id DESC",
  price_asc: "p.price_cents ASC",
  price_desc: "p.price_cents DESC",
  best: "p.sold_count DESC",
  popular: "p.sold_count * COALESCE(p.rating, 4) DESC",
  rating: "p.rating DESC, p.review_count DESC",
};

export function getProducts(filters: ProductFilters = {}) {
  const { sql: where, params } = buildWhere(filters);
  const sort = SORTS[filters.sort ?? "newest"] ?? SORTS.newest!;
  const limit = Math.min(Math.max(filters.limit ?? 12, 1), 60);
  const page = Math.max(filters.page ?? 1, 1);

  const totalRow = db.prepare(`SELECT COUNT(*) AS c FROM products p ${where}`).get(...params) as { c: number };
  const total = totalRow.c;

  const rows = db
    .prepare(`${SELECT_PRODUCT} ${where} ORDER BY ${sort} LIMIT ? OFFSET ?`)
    .all(...params, limit, (page - 1) * limit) as unknown[];

  return {
    items: rows.map(mapProduct),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
    limit,
  };
}

export function getProductBySlug(slug: string, activeOnly = true): ProductDTO | null {
  const row = db
    .prepare(`${SELECT_PRODUCT} WHERE p.slug = ? ${activeOnly ? "AND p.is_active = 1" : ""}`)
    .get(slug);
  return row ? mapProduct(row) : null;
}

export function getProductById(id: number): ProductDTO | null {
  const row = db.prepare(`${SELECT_PRODUCT} WHERE p.id = ?`).get(id);
  return row ? mapProduct(row) : null;
}

export function getRelatedProducts(product: ProductDTO, limit = 4): ProductDTO[] {
  const slugs = product.categories.map((c) => c.slug);
  if (!slugs.length) return getProducts({ limit, activeOnly: true }).items.filter((p) => p.id !== product.id);
  const placeholders = slugs.map(() => "?").join(",");
  const rows = db
    .prepare(
      `${SELECT_PRODUCT}
       WHERE p.is_active = 1 AND p.id != ?
         AND EXISTS (SELECT 1 FROM product_categories pc JOIN categories c ON c.id = pc.category_id
                      WHERE pc.product_id = p.id AND c.slug IN (${placeholders}))
       ORDER BY p.rating DESC, p.sold_count DESC LIMIT ?`
    )
    .all(product.id, ...slugs, limit) as unknown[];
  return rows.map(mapProduct);
}

export function getBrands(): string[] {
  const rows = db
    .prepare("SELECT DISTINCT brand FROM products WHERE is_active = 1 ORDER BY brand")
    .all() as { brand: string }[];
  return rows.map((r) => r.brand);
}

export function getWatchTypes(): string[] {
  const rows = db
    .prepare("SELECT DISTINCT watch_type FROM products WHERE is_active = 1 ORDER BY watch_type")
    .all() as { watch_type: string }[];
  return rows.map((r) => r.watch_type);
}

export function getPriceRange(): { min: number; max: number } {
  const row = db
    .prepare("SELECT MIN(price_cents) AS min, MAX(price_cents) AS max FROM products WHERE is_active = 1")
    .get() as { min: number | null; max: number | null };
  return { min: row.min ?? 0, max: row.max ?? 0 };
}

export function getProductColors(): { name: string; hex: string }[] {
  const rows = db.prepare("SELECT colors FROM products WHERE is_active = 1").all() as { colors: string }[];
  const map = new Map<string, string>();
  for (const r of rows) {
    try {
      const arr = JSON.parse(r.colors) as { name: string; hex: string }[];
      for (const c of arr) if (!map.has(c.name)) map.set(c.name, c.hex);
    } catch {
      /* skip */
    }
  }
  return [...map.entries()].map(([name, hex]) => ({ name, hex }));
}
