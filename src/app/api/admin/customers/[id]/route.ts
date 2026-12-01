import { NextRequest } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import db from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { formatDate, formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  status: z.enum(["active", "banned"]).optional(),
  resetPassword: z.string().min(8).max(100).optional(),
});

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) return err("Admin session required", 401);
  const { id } = await ctx.params;

  const user = db
    .prepare("SELECT id, name, email, phone, status, avatar_color, created_at FROM users WHERE id = ? AND role = 'customer'")
    .get(Number(id)) as Record<string, unknown> | undefined;
  if (!user) return err("Customer not found", 404);

  const orders = db
    .prepare(
      `SELECT id, order_number, status, payment_method, total_cents, created_at
         FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`
    )
    .all(Number(id)) as Record<string, unknown>[];

  const addresses = db
    .prepare("SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC")
    .all(Number(id)) as Record<string, unknown>[];

  const reviews = db
    .prepare(
      `SELECT r.rating, r.title, r.created_at, p.name AS product_name
         FROM reviews r JOIN products p ON p.id = r.product_id
        WHERE r.user_id = ? ORDER BY r.created_at DESC LIMIT 10`
    )
    .all(Number(id)) as Record<string, unknown>[];

  return json({
    customer: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      status: user.status,
      avatarColor: user.avatar_color,
      joinedAt: formatDate(String(user.created_at)),
    },
    orders: orders.map((o) => ({
      id: o.id,
      orderNumber: o.order_number,
      status: o.status,
      paymentMethod: o.payment_method,
      totalCents: o.total_cents,
      createdAt: formatDateTime(String(o.created_at)),
    })),
    addresses: addresses.map((a) => ({
      label: a.label,
      line1: a.line1,
      city: a.city,
      country: a.country,
      isDefault: !!a.is_default,
    })),
    reviews: reviews.map((r) => ({
      rating: r.rating,
      title: r.title,
      productName: r.product_name,
      createdAt: formatDate(String(r.created_at)),
    })),
  });
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) return err("Admin session required", 401);
  const { id } = await ctx.params;

  const user = db
    .prepare("SELECT id, role FROM users WHERE id = ?")
    .get(Number(id)) as { id: number; role: string } | undefined;
  if (!user) return err("Customer not found", 404);
  if (user.role === "admin") return err("Cannot modify an admin account", 400);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);

  if (parsed.data.status) {
    db.prepare("UPDATE users SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
      parsed.data.status,
      Number(id)
    );
  }
  if (parsed.data.resetPassword) {
    const hash = bcrypt.hashSync(parsed.data.resetPassword, 10);
    db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(
      hash,
      Number(id)
    );
  }

  return json({ ok: true });
}
