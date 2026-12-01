import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { err } from "@/lib/http";

export const dynamic = "force-dynamic";

function esc(v: unknown): string {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: NextRequest) {
  if (!(await getAdminSession())) return err("Admin session required", 401);

  const status = req.nextUrl.searchParams.get("status") ?? "all";
  const where = status && status !== "all" ? "WHERE status = ?" : "";
  const params = status && status !== "all" ? [status] : [];

  const rows = db
    .prepare(
      `SELECT order_number, customer_name, customer_email, customer_phone, city, country, status,
              payment_method, payment_status, subtotal_cents, discount_cents, shipping_cents,
              tax_cents, total_cents, coupon_code, carrier, tracking_number, created_at
         FROM orders ${where}
        ORDER BY created_at DESC`
    )
    .all(...params) as Record<string, unknown>[];

  const header = [
    "Order Number", "Customer", "Email", "Phone", "City", "Country", "Status",
    "Payment", "Payment Status", "Subtotal", "Discount", "Shipping", "Tax", "Total",
    "Coupon", "Carrier", "Tracking", "Created At",
  ];

  const lines = [header.join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.order_number, r.customer_name, r.customer_email, r.customer_phone, r.city, r.country, r.status,
        r.payment_method, r.payment_status,
        (Number(r.subtotal_cents) / 100).toFixed(2),
        (Number(r.discount_cents) / 100).toFixed(2),
        (Number(r.shipping_cents) / 100).toFixed(2),
        (Number(r.tax_cents) / 100).toFixed(2),
        (Number(r.total_cents) / 100).toFixed(2),
        r.coupon_code ?? "", r.carrier ?? "", r.tracking_number ?? "", r.created_at,
      ]
        .map(esc)
        .join(",")
    );
  }

  const csv = lines.join("\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="aurelia-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
