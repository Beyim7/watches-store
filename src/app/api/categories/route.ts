import db from "@/lib/db";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = db
    .prepare(
      `SELECT c.*,
         (SELECT COUNT(*) FROM product_categories pc
            JOIN products p ON p.id = pc.product_id AND p.is_active = 1
           WHERE pc.category_id = c.id) AS product_count
       FROM categories c
       WHERE c.is_active = 1
       ORDER BY c.sort_order ASC, c.name ASC`
    )
    .all() as {
    id: number;
    slug: string;
    name: string;
    description: string | null;
    image_url: string | null;
    product_count: number;
  }[];

  return json({
    items: rows.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description ?? "",
      imageUrl: c.image_url ?? "",
      productCount: c.product_count,
    })),
  });
}
