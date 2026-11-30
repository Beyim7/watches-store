import { NextRequest } from "next/server";
import db from "@/lib/db";
import { mapProduct } from "@/lib/products";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 2) return json({ items: [] });

  const like = `%${q}%`;
  const rows = db
    .prepare(
      `SELECT * FROM products
        WHERE is_active = 1 AND (name LIKE ? OR brand LIKE ? OR slug LIKE ? OR description LIKE ?)
        ORDER BY sold_count DESC LIMIT 8`
    )
    .all(like, like, like, like) as unknown[];

  return json({
    items: rows.map((r) => {
      const p = mapProduct(r);
      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        brand: p.brand,
        priceCents: p.priceCents,
        compareAtCents: p.compareAtCents,
        discountPercent: p.discountPercent,
        image: p.images[0] ?? null,
        rating: p.rating,
      };
    }),
  });
}
