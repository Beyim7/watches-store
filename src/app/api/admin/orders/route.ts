import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { err, json } from "@/lib/http";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await getAdminSession())) return err("Admin session required", 401);

  const sp = req.nextUrl.searchParams;
  const status = sp.get("status") ?? undefined;
  const q = sp.get("q") ?? undefined;
  const payment = sp.get("payment") ?? undefined;
  const page = Math.max(Number(sp.get("page") ?? 1) || 1, 1);
  const limit = Math.min(Number(sp.get("limit") ?? 15) || 15, 100);

  const clauses: string[] = [];
  const params: unknown[] = [];
  if (status && status !== "all") {
    clauses.push("status = ?");
    params.push(status);
  }
  if (q) {
    clauses.push("(order_number LIKE ? OR customer_name LIKE ? OR customer_email LIKE ? OR customer_phone LIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }
  if (payment && payment !== "all") {
    clauses.push("payment_method = ?");
    params.push(payment);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";

  const total = (db.prepare(`SELECT COUNT(*) AS c FROM orders ${where}`).get(...params) as { c: number }).c;

  const rows = db
    .prepare(
      `SELECT id, order_number, customer_name, customer_email, customer_phone, city, country,
              status, payment_method, payment_status, subtotal_cents, discount_cents, shipping_cents,
              tax_cents, total_cents, coupon_code, carrier, tracking_number, created_at, updated_at,
              (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = orders.id) AS item_count
         FROM orders ${where}
        ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`
    )
    .all(...params, limit, (page - 1) * limit) as Record<string, unknown>[];

  return json({
    items: rows.map((o) => ({
      id: o.id,
      orderNumber: o.order_number,
      customerName: o.customer_name,
      customerEmail: o.customer_email,
      customerPhone: o.customer_phone,
      city: o.city,
      country: o.country,
      status: o.status,
      paymentMethod: o.payment_method,
      paymentStatus: o.payment_status,
      subtotalCents: o.subtotal_cents,
      discountCents: o.discount_cents,
      shippingCents: o.shipping_cents,
      taxCents: o.tax_cents,
      totalCents: o.total_cents,
      couponCode: o.coupon_code,
      carrier: o.carrier,
      trackingNumber: o.tracking_number,
      createdAt: formatDateTime(String(o.created_at)),
      itemCount: o.item_count,
    })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
}
