import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { bannerSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) return err("Admin session required", 401);
  const { id } = await ctx.params;

  const existing = db.prepare("SELECT id FROM banners WHERE id = ?").get(Number(id));
  if (!existing) return err("Banner not found", 404);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }
  const parsed = bannerSchema.partial().safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);
  const d = parsed.data;

  const fields: string[] = [];
  const values: unknown[] = [];
  if (d.title !== undefined) { fields.push("title = ?"); values.push(d.title); }
  if (d.subtitle !== undefined) { fields.push("subtitle = ?"); values.push(d.subtitle); }
  if (d.imageUrl !== undefined) { fields.push("image_url = ?"); values.push(d.imageUrl); }
  if (d.linkUrl !== undefined) { fields.push("link_url = ?"); values.push(d.linkUrl); }
  if (d.position !== undefined) { fields.push("position = ?"); values.push(d.position); }
  if (d.sortOrder !== undefined) { fields.push("sort_order = ?"); values.push(d.sortOrder); }
  if (d.isActive !== undefined) { fields.push("is_active = ?"); values.push(d.isActive ? 1 : 0); }

  if (fields.length) db.prepare(`UPDATE banners SET ${fields.join(", ")} WHERE id = ?`).run(...values, Number(id));
  return json({ ok: true });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) return err("Admin session required", 401);
  const { id } = await ctx.params;
  db.prepare("DELETE FROM banners WHERE id = ?").run(Number(id));
  return json({ ok: true });
}
