import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { testimonialSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) return err("Admin session required", 401);
  const { id } = await ctx.params;

  const existing = db.prepare("SELECT id FROM testimonials WHERE id = ?").get(Number(id));
  if (!existing) return err("Testimonial not found", 404);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }
  const parsed = testimonialSchema.partial().safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);
  const d = parsed.data;

  const fields: string[] = [];
  const values: unknown[] = [];
  if (d.name !== undefined) { fields.push("name = ?"); values.push(d.name); }
  if (d.role !== undefined) { fields.push("role = ?"); values.push(d.role); }
  if (d.quote !== undefined) { fields.push("quote = ?"); values.push(d.quote); }
  if (d.rating !== undefined) { fields.push("rating = ?"); values.push(d.rating); }
  if (d.sortOrder !== undefined) { fields.push("sort_order = ?"); values.push(d.sortOrder); }
  if (d.isActive !== undefined) { fields.push("is_active = ?"); values.push(d.isActive ? 1 : 0); }

  if (fields.length) db.prepare(`UPDATE testimonials SET ${fields.join(", ")} WHERE id = ?`).run(...values, Number(id));
  return json({ ok: true });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) return err("Admin session required", 401);
  const { id } = await ctx.params;
  db.prepare("DELETE FROM testimonials WHERE id = ?").run(Number(id));
  return json({ ok: true });
}
