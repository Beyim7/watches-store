import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { orderStatusSchema } from "@/lib/validation";
import { formatDateTime } from "@/lib/format";
import { notify } from "@/lib/notify";

export const dynamic = "force-dynamic";

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  rejected: "Rejected",
};

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) return err("Admin session required", 401);
  const { id } = await ctx.params;

  const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(Number(id)) as
    | Record<string, unknown>
    | undefined;
  if (!order) return err("Order not found", 404);

  const items = db
    .prepare("SELECT * FROM order_items WHERE order_id = ?")
    .all(order.id) as Record<string, unknown>[];

  const user = order.user_id
    ? (db.prepare("SELECT id, name, email, phone, created_at FROM users WHERE id = ?").get(order.user_id) as
        | Record<string, unknown>
        | undefined)
    : undefined;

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
      customer: {
        name: order.customer_name,
        email: order.customer_email,
        phone: order.customer_phone,
        registered: !!user,
        userId: user?.id ?? null,
        joinedAt: user ? formatDateTime(String(user.created_at)) : null,
      },
      address: {
        line1: order.address_line1,
        line2: order.address_line2,
        city: order.city,
        postalCode: order.postal_code,
        country: order.country,
      },
      subtotalCents: order.subtotal_cents,
      discountCents: order.discount_cents,
      shippingCents: order.shipping_cents,
      taxCents: order.tax_cents,
      totalCents: order.total_cents,
      couponCode: order.coupon_code,
      notes: order.notes,
      carrier: order.carrier,
      trackingNumber: order.tracking_number,
      createdAt: formatDateTime(String(order.created_at)),
      updatedAt: formatDateTime(String(order.updated_at)),
      history,
      items: items.map((i) => ({
        id: i.id,
        productId: i.product_id,
        name: i.product_name,
        slug: i.product_slug,
        image: i.product_image,
        brand: i.brand,
        unitPriceCents: i.unit_price_cents,
        compareAtCents: i.compare_at_cents,
        quantity: i.quantity,
        subtotalCents: i.subtotal_cents,
        color: i.color,
        size: i.size,
      })),
    },
  });
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) return err("Admin session required", 401);
  const { id } = await ctx.params;

  const orderId = Number(id);
  const order = db
    .prepare("SELECT id, order_number, status, status_history, user_id, customer_name FROM orders WHERE id = ?")
    .get(orderId) as
    | { id: number; order_number: string; status: string; status_history: string; user_id: number | null; customer_name: string }
    | undefined;
  if (!order) return err("Order not found", 404);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }
  const parsed = orderStatusSchema.safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);
  const d = parsed.data;

  let history: { status: string; at: string; note?: string }[] = [];
  try {
    history = JSON.parse(order.status_history);
  } catch {
    history = [];
  }

  const changed = d.status !== order.status;
  if (changed) {
    history.push({
      status: d.status,
      at: new Date().toISOString(),
      note: d.note || undefined,
    });
  }

  const tx = db.transaction(() => {
    const fields = ["status = ?", "status_history = ?", "updated_at = datetime('now')"];
    const values: unknown[] = [d.status, JSON.stringify(history)];

    if (d.carrier !== undefined) { fields.push("carrier = ?"); values.push(d.carrier || null); }
    if (d.trackingNumber !== undefined) { fields.push("tracking_number = ?"); values.push(d.trackingNumber || null); }
    if (d.paymentStatus !== undefined) { fields.push("payment_status = ?"); values.push(d.paymentStatus); }

    // Restock on cancel/reject
    if ((d.status === "cancelled" || d.status === "rejected") && order.status !== "cancelled" && order.status !== "rejected") {
      const items = db
        .prepare("SELECT product_id, quantity FROM order_items WHERE order_id = ?")
        .all(orderId) as { product_id: number | null; quantity: number }[];
      for (const it of items) {
        if (it.product_id) db.prepare("UPDATE products SET stock = stock + ? WHERE id = ?").run(it.quantity, it.product_id);
      }
    }

    db.prepare(`UPDATE orders SET ${fields.join(", ")} WHERE id = ?`).run(...values, orderId);
  });
  tx();

  if (changed) {
    const label = STATUS_LABELS[d.status] ?? d.status;
    if (order.user_id) {
      notify({
        userId: order.user_id,
        type: "order_update",
        title: `Order ${order.order_number}: ${label}`,
        body: d.note || `Your order status has been updated to ${label}.`,
        link: "/account/orders",
      });
    }
    notify({
      type: "system",
      title: `Order ${order.order_number} → ${label}`,
      body: `Updated by manager${d.note ? ` — ${d.note}` : ""}`,
      link: `/admin/orders/${orderId}`,
    });
  }

  return json({ ok: true, status: d.status });
}
