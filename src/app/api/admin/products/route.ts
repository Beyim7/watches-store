import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { productSchema } from "@/lib/validation";
import { getProducts, type ProductFilters } from "@/lib/products";
import { slugify } from "@/lib/utils";
import { notify } from "@/lib/notify";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await getAdminSession())) return err("Admin session required", 401);

  const sp = req.nextUrl.searchParams;
  const filters: ProductFilters = {
    q: sp.get("q") ?? undefined,
    category: sp.get("category") ?? undefined,
    brand: sp.get("brand") ?? undefined,
    sort: (sp.get("sort") as ProductFilters["sort"]) ?? "newest",
    page: Number(sp.get("page") ?? 1) || 1,
    limit: Number(sp.get("limit") ?? 12) || 12,
    activeOnly: false,
  };
  if (sp.get("status") === "active") filters.activeOnly = true;
  if (sp.get("status") === "inactive") filters.activeOnly = false;

  const result = getProducts(filters);

  // include inactive-only view: getProducts with activeOnly=false returns all — good.
  return json(result);
}

export async function POST(req: NextRequest) {
  if (!(await getAdminSession())) return err("Admin session required", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }

  const parsed = productSchema.safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);
  const d = parsed.data;

  const slugBase = slugify(d.name);
  let slug = slugBase;
  let n = 2;
  while (db.prepare("SELECT id FROM products WHERE slug = ?").get(slug)) slug = `${slugBase}-${n++}`;

  if (!d.images.length) return err("At least one product image is required", 400);

  const tx = db.transaction(() => {
    const info = db
      .prepare(
        `INSERT INTO products
         (slug, name, brand, description, gender, watch_type, price_cents, compare_at_cents, stock,
          low_stock_threshold, colors, sizes, specs, images, is_featured, is_new, is_best, is_active,
          created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
      )
      .run(
        slug, d.name, d.brand, d.description, d.gender, d.watchType, d.priceCents,
        d.compareAtCents ?? null, d.stock, d.lowStockThreshold,
        JSON.stringify(d.colors), JSON.stringify(d.sizes), JSON.stringify(d.specs),
        JSON.stringify(d.images),
        d.isFeatured ? 1 : 0, d.isNew ? 1 : 0, d.isBest ? 1 : 0, d.isActive ? 1 : 0
      );
    const id = Number(info.lastInsertRowid);
    const link = db.prepare("INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES (?, ?)");
    for (const catId of d.categoryIds) link.run(id, catId);
    return id;
  });

  const id = tx();
  notify({ type: "system", title: `Product created: ${d.name}`, link: "/admin/products" });

  return json({ ok: true, id, slug }, { status: 201 });
}
