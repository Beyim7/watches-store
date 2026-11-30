import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { couponSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) return err("Admin session required", 401);
  const { id } = await ctx.params;

  const existing = db.prepare("SELECT id FROM coupons WHERE id = ?").get(Number(id));
  if (!existing) return err("Coupon not found", 404);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }
  const parsed = couponSchema.partial().safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);
  const d = parsed.data;

  const fields: string[] = [];
  const values: unknown[] = [];
  if (d.code !== undefined) { fields.push("code = ?"); values.push(d.code.toUpperCase()); }
  if (d.type !== undefined) { fields.push("type = ?"); values.push(d.type); }
  if (d.value !== undefined) { fields.push("value = ?"); values.push(d.value); }
  if (d.minSubtotalCents !== undefined) { fields.push("min_subtotal_cents = ?"); values.push(d.minSubtotalCents); }
  if (d.startsAt !== undefined) { fields.push("starts_at = ?"); values.push(d.startsAt || null); }
  if (d.endsAt !== undefined) { fields.push("ends_at = ?"); values.push(d.endsAt || null); }
  if (d.usageLimit !== undefined) { fields.push("usage_limit = ?"); values.push(d.usageLimit ?? null); }
  if (d.isActive !== undefined) { fields.push("is_active = ?"); values.push(d.isActive ? 1 : 0); }
  if (d.description !== undefined) { fields.push("description = ?"); values.push(d.description); }

  if (fields.length) {
    db.prepare(`UPDATE coupons SET ${fields.join(", ")} WHERE id = ?`).run(...values, Number(id));
  }
  return json({ ok: true });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) return err("Admin session required", 401);
  const { id } = await ctx.params;
  db.prepare("DELETE FROM coupons WHERE id = ?").run(Number(id));
  return json({ ok: true });
}
