import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getProductBySlug, getRelatedProducts } from "@/lib/products";
import { err, json } from "@/lib/http";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const product = getProductBySlug(slug);
  if (!product) return err("Product not found", 404);

  const reviews = db
    .prepare(
      `SELECT r.id, r.rating, r.title, r.body, r.is_verified, r.created_at,
              u.name AS user_name, u.avatar_color
         FROM reviews r JOIN users u ON u.id = r.user_id
        WHERE r.product_id = ? AND r.is_approved = 1
        ORDER BY r.created_at DESC LIMIT 50`
    )
    .all(product.id) as {
    id: number;
    rating: number;
    title: string;
    body: string;
    is_verified: number;
    created_at: string;
    user_name: string;
    avatar_color: string;
  }[];

  const related = getRelatedProducts(product, 4);

  return json({
    product,
    reviews: reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      body: r.body,
      isVerified: !!r.is_verified,
      createdAt: formatDate(r.created_at),
      author: r.user_name,
      avatarColor: r.avatar_color,
    })),
    related,
  });
}
