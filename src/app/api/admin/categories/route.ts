import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { categorySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getAdminSession())) return err("Admin session required", 401);

  const rows = db
    .prepare(
      `SELECT c.*,
         (SELECT COUNT(*) FROM product_categories pc WHERE pc.category_id = c.id) AS product_count
       FROM categories c ORDER BY c.sort_order ASC, c.id ASC`
    )
    .all() as {
    id: number;
    slug: string;
    name: string;
    description: string | null;
    image_url: string | null;
    sort_order: number;
    is_active: number;
    product_count: number;
  }[];

  return json({
    items: rows.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description ?? "",
      imageUrl: c.image_url ?? "",
      sortOrder: c.sort_order,
      isActive: !!c.is_active,
      productCount: c.product_count,
    })),
  });
}

export async function POST(req: NextRequest) {
  if (!(await getAdminSession())) return err("Admin session required", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);

  const d = parsed.data;
  if (db.prepare("SELECT id FROM categories WHERE slug = ?").get(d.slug))
    return err("A category with this slug already exists", 409);

  const info = db
    .prepare(
      "INSERT INTO categories (slug, name, description, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .run(d.slug, d.name, d.description || null, d.imageUrl || null, d.sortOrder, d.isActive ? 1 : 0);

  return json({ ok: true, id: Number(info.lastInsertRowid) }, { status: 201 });
}
