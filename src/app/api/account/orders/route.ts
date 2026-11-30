import db from "@/lib/db";
import { getSession } from "@/lib/auth";
import { err, json } from "@/lib/http";
import { formatDate, formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) return err("Sign in required", 401);

  const orders = db
    .prepare(
      `SELECT id, order_number, status, payment_method, payment_status, subtotal_cents, discount_cents,
              shipping_cents, tax_cents, total_cents, coupon_code, carrier, tracking_number,
              created_at, updated_at, status_history
         FROM orders WHERE user_id = ? ORDER BY created_at DESC`
    )
    .all(Number(session.sub)) as {
    id: number;
    order_number: string;
    status: string;
    payment_method: string;
    payment_status: string;
    subtotal_cents: number;
    discount_cents: number;
    shipping_cents: number;
    tax_cents: number;
    total_cents: number;
    coupon_code: string | null;
    carrier: string | null;
    tracking_number: string | null;
    created_at: string;
    updated_at: string;
    status_history: string;
  }[];

  const ids = orders.map((o) => o.id);
  const itemMap = new Map<number, { name: string; image: string | null; quantity: number }[]>();
  if (ids.length) {
    const items = db
      .prepare(
        `SELECT order_id, product_name, product_image, quantity FROM order_items
          WHERE order_id IN (${ids.map(() => "?").join(",")})`
      )
      .all(...ids) as { order_id: number; product_name: string; product_image: string | null; quantity: number }[];
    for (const it of items) {
      const arr = itemMap.get(it.order_id) ?? [];
      arr.push({ name: it.product_name, image: it.product_image, quantity: it.quantity });
      itemMap.set(it.order_id, arr);
    }
  }

  return json({
    items: orders.map((o) => {
      let history: { status: string; at: string; note?: string }[] = [];
      try {
        history = JSON.parse(o.status_history);
      } catch {
        history = [];
      }
      return {
        id: o.id,
        orderNumber: o.order_number,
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
        createdAt: formatDateTime(o.created_at),
        history,
        items: itemMap.get(o.id) ?? [],
      };
    }),
  });
}
