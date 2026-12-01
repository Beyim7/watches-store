import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { productSchema } from "@/lib/validation";
import { getProductById } from "@/lib/products";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) return err("Admin session required", 401);
  const { id } = await ctx.params;

  const product = getProductById(Number(id));
  if (!product) return err("Product not found", 404);
  return json({ product });
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) return err("Admin session required", 401);
  const { id } = await ctx.params;

  const productId = Number(id);
  const existing = db.prepare("SELECT id FROM products WHERE id = ?").get(productId);
  if (!existing) return err("Product not found", 404);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }

  const parsed = productSchema.partial().safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);
  const d = parsed.data;

  const tx = db.transaction(() => {
    const fields: string[] = [];
    const values: unknown[] = [];
    const set = (col: string, val: unknown) => {
      fields.push(`${col} = ?`);
      values.push(val);
    };

    if (d.name !== undefined) set("name", d.name);
    if (d.brand !== undefined) set("brand", d.brand);
    if (d.description !== undefined) set("description", d.description);
    if (d.gender !== undefined) set("gender", d.gender);
    if (d.watchType !== undefined) set("watch_type", d.watchType);
    if (d.priceCents !== undefined) set("price_cents", d.priceCents);
    if (d.compareAtCents !== undefined) set("compare_at_cents", d.compareAtCents ?? null);
    if (d.stock !== undefined) set("stock", d.stock);
    if (d.lowStockThreshold !== undefined) set("low_stock_threshold", d.lowStockThreshold);
    if (d.colors !== undefined) set("colors", JSON.stringify(d.colors));
    if (d.sizes !== undefined) set("sizes", JSON.stringify(d.sizes));
    if (d.specs !== undefined) set("specs", JSON.stringify(d.specs));
    if (d.images !== undefined) set("images", JSON.stringify(d.images));
    if (d.isFeatured !== undefined) set("is_featured", d.isFeatured ? 1 : 0);
    if (d.isNew !== undefined) set("is_new", d.isNew ? 1 : 0);
    if (d.isBest !== undefined) set("is_best", d.isBest ? 1 : 0);
    if (d.isActive !== undefined) set("is_active", d.isActive ? 1 : 0);
    set("updated_at", "datetime('now')".replace("datetime('now')", new Date().toISOString().slice(0, 19).replace("T", " ")));

    if (fields.length) {
      db.prepare(`UPDATE products SET ${fields.join(", ")} WHERE id = ?`).run(...values, productId);
    }

    if (d.categoryIds !== undefined) {
      db.prepare("DELETE FROM product_categories WHERE product_id = ?").run(productId);
      const link = db.prepare("INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES (?, ?)");
      for (const catId of d.categoryIds) link.run(productId, catId);
    }
  });
  tx();

  return json({ ok: true });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) return err("Admin session required", 401);
  const { id } = await ctx.params;

  const productId = Number(id);
  const used = db
    .prepare("SELECT COUNT(*) AS c FROM order_items WHERE product_id = ?")
    .get(productId) as { c: number };

  if (used.c > 0) {
    // Soft-delete to preserve order history integrity
    db.prepare("UPDATE products SET is_active = 0, updated_at = datetime('now') WHERE id = ?").run(productId);
    return json({ ok: true, softDeleted: true });
  }

  db.prepare("DELETE FROM products WHERE id = ?").run(productId);
  return json({ ok: true, softDeleted: false });
}
