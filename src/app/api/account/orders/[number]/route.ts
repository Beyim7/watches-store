import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getSession } from "@/lib/auth";
import { err, json } from "@/lib/http";
import { formatDateTime } from "@/lib/format";
import { notify } from "@/lib/notify";

export const dynamic = "force-dynamic";

const CANCELABLE = new Set(["pending", "confirmed"]);

export async function GET(_req: NextRequest, ctx: { params: Promise<{ number: string }> }) {
  const session = await getSession();
  if (!session) return err("Sign in required", 401);
  const { number } = await ctx.params;

  const order = db
    .prepare("SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?) AND user_id = ?")
    .get(number, Number(session.sub)) as Record<string, unknown> | undefined;
  if (!order) return err("Order not found", 404);

  const items = db
    .prepare("SELECT * FROM order_items WHERE order_id = ?")
    .all(order.id) as Record<string, unknown>[];

  let history: { status: string; at: string; note?: string }[] = [];
  try {
    history = JSON.parse(String(order.status_history));
  } catch {
    history = [];
  }

  return json({
    order: {
      id: order.id,
      orderNumber: order.order_number,
      status: order.status,
      paymentMethod: order.payment_method,
      paymentStatus: order.payment_status,
      subtotalCents: order.subtotal_cents,
      discountCents: order.discount_cents,
      shippingCents: order.shipping_cents,
      taxCents: order.tax_cents,
      totalCents: order.total_cents,
      couponCode: order.coupon_code,
      carrier: order.carrier,
      trackingNumber: order.tracking_number,
      customerName: order.customer_name,
      customerEmail: order.customer_email,
      customerPhone: order.customer_phone,
      address: {
        line1: order.address_line1,
        line2: order.address_line2,
        city: order.city,
        postalCode: order.postal_code,
        country: order.country,
      },
      notes: order.notes,
      createdAt: formatDateTime(String(order.created_at)),
      history,
      canCancel: CANCELABLE.has(String(order.status)),
      items: items.map((i) => ({
        name: i.product_name,
        slug: i.product_slug,
        image: i.product_image,
        brand: i.brand,
        unitPriceCents: i.unit_price_cents,
        quantity: i.quantity,
        subtotalCents: i.subtotal_cents,
        color: i.color,
        size: i.size,
      })),
    },
  });
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ number: string }> }) {
  const session = await getSession();
  if (!session) return err("Sign in required", 401);
  const { number } = await ctx.params;

  let body: { action?: string } = {};
  try {
    body = await req.json();
  } catch {
    /* optional body */
  }
  if (body.action !== "cancel") return err("Unknown action", 400);

  const order = db
    .prepare("SELECT id, status, status_history FROM orders WHERE UPPER(order_number) = UPPER(?) AND user_id = ?")
    .get(number, Number(session.sub)) as
    | { id: number; status: string; status_history: string }
    | undefined;
  if (!order) return err("Order not found", 404);
  if (!CANCELABLE.has(order.status)) return err("This order can no longer be cancelled", 400);

  let history: { status: string; at: string; note?: string }[] = [];
  try {
    history = JSON.parse(order.status_history);
  } catch {
    history = [];
  }
  history.push({ status: "cancelled", at: new Date().toISOString(), note: "Cancelled by customer" });

  // restore stock
  const tx = db.transaction(() => {
    const items = db
      .prepare("SELECT product_id, quantity FROM order_items WHERE order_id = ?")
      .all(order.id) as { product_id: number | null; quantity: number }[];
    for (const it of items) {
      if (it.product_id) {
        db.prepare("UPDATE products SET stock = stock + ? WHERE id = ?").run(it.quantity, it.product_id);
      }
    }
    db.prepare(
      "UPDATE orders SET status = 'cancelled', status_history = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(JSON.stringify(history), order.id);
  });
  tx();

  notify({
    type: "order_update",
    title: `Order ${number} cancelled`,
    body: "Your order was cancelled at your request. Any stock has been released.",
    link: "/account/orders",
  });

  return json({ ok: true, status: "cancelled" });
}
