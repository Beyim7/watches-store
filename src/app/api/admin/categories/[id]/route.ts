import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { categorySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) return err("Admin session required", 401);
  const { id } = await ctx.params;

  const existing = db.prepare("SELECT id FROM categories WHERE id = ?").get(Number(id));
  if (!existing) return err("Category not found", 404);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }
  const parsed = categorySchema.partial().safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);
  const d = parsed.data;

  const fields: string[] = [];
  const values: unknown[] = [];
  if (d.name !== undefined) { fields.push("name = ?"); values.push(d.name); }
  if (d.slug !== undefined) {
    const clash = db.prepare("SELECT id FROM categories WHERE slug = ? AND id != ?").get(d.slug, Number(id));
    if (clash) return err("A category with this slug already exists", 409);
    fields.push("slug = ?"); values.push(d.slug);
  }
  if (d.description !== undefined) { fields.push("description = ?"); values.push(d.description || null); }
  if (d.imageUrl !== undefined) { fields.push("image_url = ?"); values.push(d.imageUrl || null); }
  if (d.sortOrder !== undefined) { fields.push("sort_order = ?"); values.push(d.sortOrder); }
  if (d.isActive !== undefined) { fields.push("is_active = ?"); values.push(d.isActive ? 1 : 0); }

  if (fields.length) {
    db.prepare(`UPDATE categories SET ${fields.join(", ")} WHERE id = ?`).run(...values, Number(id));
  }
  return json({ ok: true });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) return err("Admin session required", 401);
  const { id } = await ctx.params;

  const count = db
    .prepare("SELECT COUNT(*) AS c FROM product_categories WHERE category_id = ?")
    .get(Number(id)) as { c: number };

  if (count.c > 0) {
    return err(`This category is used by ${count.c} product link(s). Reassign them first.`, 409);
  }
  db.prepare("DELETE FROM categories WHERE id = ?").run(Number(id));
  return json({ ok: true });
}
