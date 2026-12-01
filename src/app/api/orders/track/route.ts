import { NextRequest } from "next/server";
import db from "@/lib/db";
import { err, json } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const number = (req.nextUrl.searchParams.get("number") ?? "").trim();
  if (!number) return err("Order number is required");

  const order = db
    .prepare(
      `SELECT id, order_number, status, payment_method, payment_status, carrier, tracking_number,
              created_at, updated_at, status_history, customer_name, city, country, total_cents
         FROM orders WHERE UPPER(order_number) = UPPER(?)`
    )
    .get(number) as
    | {
        id: number;
        order_number: string;
        status: string;
        payment_method: string;
        payment_status: string;
        carrier: string | null;
        tracking_number: string | null;
        created_at: string;
        updated_at: string;
        status_history: string;
        customer_name: string;
        city: string;
        country: string;
        total_cents: number;
      }
    | undefined;

  if (!order) return err("No order found with that number", 404);

  const items = db
    .prepare(
      "SELECT product_name, product_image, quantity, subtotal_cents, color, size FROM order_items WHERE order_id = ?"
    )
    .all(order.id) as {
    product_name: string;
    product_image: string | null;
    quantity: number;
    subtotal_cents: number;
    color: string | null;
    size: string | null;
  }[];

  let history: { status: string; at: string; note?: string }[] = [];
  try {
    history = JSON.parse(order.status_history);
  } catch {
    history = [];
  }

  return json({
    order: {
      orderNumber: order.order_number,
      status: order.status,
      paymentMethod: order.payment_method,
      paymentStatus: order.payment_status,
      carrier: order.carrier,
      trackingNumber: order.tracking_number,
      createdAt: order.created_at,
      updatedAt: order.updated_at,
      destination: `${order.city}, ${order.country}`,
      totalCents: order.total_cents,
      history,
      items: items.map((i) => ({
        name: i.product_name,
        image: i.product_image,
        quantity: i.quantity,
        subtotalCents: i.subtotal_cents,
        color: i.color,
        size: i.size,
      })),
    },
  });
}
