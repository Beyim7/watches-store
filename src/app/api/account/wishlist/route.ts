import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getSession } from "@/lib/auth";
import { err, json } from "@/lib/http";
import { mapProduct } from "@/lib/products";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) return err("Sign in required", 401);

  const rows = db
    .prepare(
      `SELECT p.*,
         (SELECT json_group_array(json_object('id', c.id, 'slug', c.slug, 'name', c.name))
            FROM product_categories pc JOIN categories c ON c.id = pc.category_id
           WHERE pc.product_id = p.id) AS categories_json
       FROM wishlists w JOIN products p ON p.id = w.product_id
      WHERE w.user_id = ?
      ORDER BY w.created_at DESC`
    )
    .all(Number(session.sub)) as unknown[];

  return json({ items: rows.map(mapProduct) });
}

/** Toggles a product in the wishlist. */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return err("Sign in required", 401);

  let body: { productId?: number } = {};
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }
  const productId = Number(body.productId);
  if (!Number.isInteger(productId) || productId <= 0) return err("productId is required");

  const product = db.prepare("SELECT id FROM products WHERE id = ?").get(productId);
  if (!product) return err("Product not found", 404);

  const userId = Number(session.sub);
  const existing = db
    .prepare("SELECT product_id FROM wishlists WHERE user_id = ? AND product_id = ?")
    .get(userId, productId);

  if (existing) {
    db.prepare("DELETE FROM wishlists WHERE user_id = ? AND product_id = ?").run(userId, productId);
    return json({ ok: true, active: false });
  }

  db.prepare("INSERT INTO wishlists (user_id, product_id) VALUES (?, ?)").run(userId, productId);
  return json({ ok: true, active: true }, { status: 201 });
}
