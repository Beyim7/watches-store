import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { couponSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getAdminSession())) return err("Admin session required", 401);

  const rows = db.prepare("SELECT * FROM coupons ORDER BY created_at DESC").all() as Record<string, unknown>[];

  return json({
    items: rows.map((c) => ({
      id: c.id,
      code: c.code,
      type: c.type,
      value: c.value,
      minSubtotalCents: c.min_subtotal_cents,
      startsAt: c.starts_at,
      endsAt: c.ends_at,
      usageLimit: c.usage_limit,
      usedCount: c.used_count,
      isActive: !!c.is_active,
      description: c.description,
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
  const parsed = couponSchema.safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);
  const d = parsed.data;

  if (d.type === "percent" && d.value > 100) return err("Percent discount cannot exceed 100", 400);
  if (db.prepare("SELECT id FROM coupons WHERE UPPER(code) = UPPER(?)").get(d.code))
    return err("A coupon with this code already exists", 409);

  const info = db
    .prepare(
      `INSERT INTO coupons (code, type, value, min_subtotal_cents, starts_at, ends_at, usage_limit, is_active, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      d.code.toUpperCase(), d.type, d.value, d.minSubtotalCents,
      d.startsAt || null, d.endsAt || null, d.usageLimit ?? null,
      d.isActive ? 1 : 0, d.description
    );

  return json({ ok: true, id: Number(info.lastInsertRowid) }, { status: 201 });
}
