import { NextRequest } from "next/server";
import { z } from "zod";
import db from "@/lib/db";
import { getSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { checkoutSchema } from "@/lib/validation";
import { getSettingNumber } from "@/lib/settings";
import { evaluateCoupon } from "@/lib/coupons";
import { notify } from "@/lib/notify";
import { orderNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

type ProductRow = {
  id: number;
  slug: string;
  name: string;
  brand: string;
  price_cents: number;
  compare_at_cents: number | null;
  stock: number;
  images: string;
  is_active: number;
};

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);
  const data = parsed.data;

  // Idempotency: the same client token never creates a duplicate order.
  const existing = db
    .prepare("SELECT order_number, total_cents, status FROM orders WHERE client_token = ?")
    .get(data.clientToken) as { order_number: string; total_cents: number; status: string } | undefined;
  if (existing) {
    return json(
      { ok: true, duplicate: true, orderNumber: existing.order_number, totalCents: existing.total_cents, status: existing.status },
      { status: 200 }
    );
  }

  // Load authoritative product data.
  const ids = data.items.map((i) => i.productId);
  const rows = db
    .prepare(`SELECT * FROM products WHERE id IN (${ids.map(() => "?").join(",")})`)
    .all(...ids) as ProductRow[];
  const byId = new Map(rows.map((r) => [Number(r.id), r]));

  let subtotal = 0;
  const lineItems: {
    product: ProductRow;
    quantity: number;
    color?: string;
    size?: string;
    subtotalCents: number;
  }[] = [];

  for (const item of data.items) {
    const p = byId.get(item.productId);
    if (!p || !p.is_active) return err("One or more products in your cart are no longer available", 409);
    if (p.stock < item.quantity)
      return err(`Only ${p.stock} unit(s) of "${p.name}" remain in stock`, 409);
    const lineSubtotal = p.price_cents * item.quantity;
    subtotal += lineSubtotal;
    lineItems.push({ product: p, quantity: item.quantity, color: item.color, size: item.size, subtotalCents: lineSubtotal });
  }

  // Coupon
  let discount = 0;
  let couponCode: string | null = null;
  if (data.couponCode?.trim()) {
    const result = evaluateCoupon(data.couponCode, subtotal);
    if (!result.ok) return err(result.error, 400);
    discount = result.coupon.discountCents;
    couponCode = result.coupon.code;
  }

  // Shipping & tax (server-authoritative)
  const afterDiscount = subtotal - discount;
  const flat = getSettingNumber("shipping_flat_cents", 1500);
  const freeOver = getSettingNumber("free_shipping_threshold_cents", 50000);
  const shipping = afterDiscount >= freeOver ? 0 : flat;
  const taxRate = getSettingNumber("tax_rate_percent", 5);
  const tax = Math.round((afterDiscount * taxRate) / 100);
  const total = afterDiscount + shipping + tax;

  const session = await getSession();
  const userId = session && session.role === "customer" ? Number(session.sub) : null;
  const num = orderNumber();

  try {
    const tx = db.transaction(() => {
      const history = [{ status: "pending", at: new Date().toISOString() }];
      const info = db
        .prepare(
          `INSERT INTO orders
           (order_number, user_id, customer_name, customer_email, customer_phone,
            address_line1, address_line2, city, postal_code, country,
            status, payment_method, payment_status, subtotal_cents, discount_cents,
            shipping_cents, tax_cents, total_cents, coupon_code, notes, client_token,
            status_history, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, 'unpaid', ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
        )
        .run(
          num,
          userId,
          data.customer.name,
          data.customer.email,
          data.customer.phone,
          data.address.line1,
          data.address.line2 || null,
          data.address.city,
          data.address.postalCode || null,
          data.address.country,
          data.paymentMethod,
          subtotal,
          discount,
          shipping,
          tax,
          total,
          couponCode,
          data.notes || null,
          data.clientToken,
          JSON.stringify(history)
        );

      const orderId = Number(info.lastInsertRowid);

      const itemInsert = db.prepare(
        `INSERT INTO order_items
         (order_id, product_id, product_name, product_slug, product_image, brand,
          unit_price_cents, compare_at_cents, quantity, subtotal_cents, color, size)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const stockUpdate = db.prepare("UPDATE products SET stock = stock - ? WHERE id = ?");

      for (const line of lineItems) {
        itemInsert.run(
          orderId,
          line.product.id,
          line.product.slug ? line.product.name : line.product.name,
          line.product.slug,
          (() => {
            try {
              const imgs = JSON.parse(line.product.images) as string[];
              return imgs[0] ?? null;
            } catch {
              return null;
            }
          })(),
          line.product.brand,
          line.product.price_cents,
          line.product.compare_at_cents,
          line.quantity,
          line.subtotalCents,
          line.color ?? null,
          line.size ?? null
        );
        stockUpdate.run(line.quantity, line.product.id);
      }

      if (couponCode) {
        db.prepare("UPDATE coupons SET used_count = used_count + 1 WHERE UPPER(code) = UPPER(?)").run(couponCode);
      }

      return orderId;
    });

    const orderId = tx();

    notify({
      type: "new_order",
      title: `New order ${num}`,
      body: `${data.customer.name} placed a $${(total / 100).toFixed(2)} order (${data.paymentMethod === "cod" ? "Cash on delivery" : "Bank transfer"}).`,
      link: "/admin/orders",
    });

    // Stock alert if any line item dropped to/below threshold
    for (const line of lineItems) {
      const after = (
        db.prepare("SELECT stock, low_stock_threshold FROM products WHERE id = ?").get(line.product.id) as {
          stock: number;
          low_stock_threshold: number;
        }
      );
      if (after.stock <= after.low_stock_threshold) {
        notify({
          type: "stock_alert",
          title: `Low stock: ${line.product.name}`,
          body: `Only ${after.stock} unit(s) remaining.`,
          link: "/admin/products",
        });
      }
    }

    if (userId) {
      notify({
        userId,
        type: "order_update",
        title: `Order ${num} received`,
        body: "We have received your order and will confirm it shortly.",
        link: "/account/orders",
      });
    }

    return json({ ok: true, orderNumber: num, totalCents: total, status: "pending" }, { status: 201 });
  } catch (e) {
    const message = e instanceof Error ? e.message : "";
    if (message.includes("UNIQUE")) {
      const dup = db
        .prepare("SELECT order_number FROM orders WHERE client_token = ?")
        .get(data.clientToken) as { order_number: string } | undefined;
      if (dup) return json({ ok: true, duplicate: true, orderNumber: dup.order_number, status: "pending" });
    }
    console.error("checkout failed", e);
    return err("We could not complete your order. Please try again.", 500);
  }
}

const _unused = z;
void _unused;
