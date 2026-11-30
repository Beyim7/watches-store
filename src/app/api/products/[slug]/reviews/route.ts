import { NextRequest } from "next/server";
import { z } from "zod";
import db from "@/lib/db";
import { getSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { reviewSchema } from "@/lib/validation";

function recomputeRating(productId: number) {
  db.prepare(
    `UPDATE products SET
       rating = COALESCE((SELECT ROUND(AVG(rating), 1) FROM reviews r WHERE r.product_id = ? AND r.is_approved = 1), 0),
       review_count = (SELECT COUNT(*) FROM reviews r WHERE r.product_id = ? AND r.is_approved = 1)
     WHERE id = ?`
  ).run(productId, productId, productId);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "customer") return err("Please sign in to write a review", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);

  const userId = Number(session.sub);
  const { productId, rating, title, body: text } = parsed.data;

  const product = db
    .prepare("SELECT id FROM products WHERE id = ? AND is_active = 1")
    .get(productId);
  if (!product) return err("Product not found", 404);

  const existing = db
    .prepare("SELECT id FROM reviews WHERE product_id = ? AND user_id = ?")
    .get(productId, userId);
  if (existing) return err("You have already reviewed this product", 409);

  const delivered = db
    .prepare(
      `SELECT o.id FROM orders o
         JOIN order_items oi ON oi.order_id = o.id
        WHERE o.user_id = ? AND oi.product_id = ? AND o.status = 'delivered'
        LIMIT 1`
    )
    .get(userId, productId);

  db.prepare(
    `INSERT INTO reviews (product_id, user_id, order_id, rating, title, body, is_verified)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(productId, userId, delivered ? (delivered as { id: number }).id : null, rating, title, text, delivered ? 1 : 0);

  recomputeRating(productId);
  return json({ ok: true }, { status: 201 });
}

const querySchema = z.object({ productId: z.coerce.number().int().positive() });

export async function GET(req: NextRequest) {
  const parsed = querySchema.safeParse({
    productId: req.nextUrl.searchParams.get("productId"),
  });
  if (!parsed.success) return err("productId is required", 400);

  const rows = db
    .prepare(
      `SELECT r.id, r.rating, r.title, r.body, r.is_verified, r.created_at,
              u.name AS user_name, u.avatar_color
         FROM reviews r JOIN users u ON u.id = r.user_id
        WHERE r.product_id = ? AND r.is_approved = 1
        ORDER BY r.created_at DESC LIMIT 50`
    )
    .all(parsed.data.productId) as {
    id: number;
    rating: number;
    title: string;
    body: string;
    is_verified: number;
    created_at: string;
    user_name: string;
    avatar_color: string;
  }[];

  return json({
    items: rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      body: r.body,
      isVerified: !!r.is_verified,
      createdAt: r.created_at.slice(0, 10),
      author: r.user_name,
      avatarColor: r.avatar_color,
    })),
  });
}
