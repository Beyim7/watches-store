import db from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { err, json } from "@/lib/http";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getAdminSession())) return err("Admin session required", 401);

  const totals = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM products) AS products,
        (SELECT COUNT(*) FROM products WHERE is_active = 1) AS active_products,
        (SELECT COUNT(*) FROM orders) AS orders,
        (SELECT COUNT(*) FROM users WHERE role = 'customer') AS customers,
        (SELECT COALESCE(SUM(total_cents), 0) FROM orders WHERE status NOT IN ('cancelled','rejected')) AS revenue,
        (SELECT COUNT(*) FROM orders WHERE status = 'pending') AS pending,
        (SELECT COUNT(*) FROM orders WHERE status = 'delivered') AS delivered,
        (SELECT COUNT(*) FROM orders WHERE status IN ('confirmed','processing','shipped')) AS in_progress,
        (SELECT COUNT(*) FROM products WHERE stock <= low_stock_threshold) AS low_stock,
        (SELECT COUNT(*) FROM products WHERE stock = 0) AS out_of_stock,
        (SELECT COUNT(*) FROM reviews) AS reviews,
        (SELECT COUNT(*) FROM newsletter) AS subscribers`
    )
    .get() as Record<string, number>;

  // Sales for the last 14 days
  const salesRows = db
    .prepare(
      `SELECT date(created_at) AS day,
              COALESCE(SUM(CASE WHEN status NOT IN ('cancelled','rejected') THEN total_cents END), 0) AS revenue,
              COUNT(*) AS orders
         FROM orders
        WHERE created_at >= datetime('now', '-13 days')
        GROUP BY day ORDER BY day ASC`
    )
    .all() as { day: string; revenue: number; orders: number }[];

  const salesMap = new Map(salesRows.map((r) => [r.day, r]));
  const sales: { day: string; label: string; revenue: number; orders: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    const row = salesMap.get(key);
    sales.push({
      day: key,
      label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      revenue: row ? Number(row.revenue) : 0,
      orders: row ? row.orders : 0,
    });
  }

  // Status distribution
  const statusRows = db
    .prepare("SELECT status, COUNT(*) AS c FROM orders GROUP BY status")
    .all() as { status: string; c: number }[];

  // Top products
  const topProducts = db
    .prepare(
      `SELECT name, brand, sold_count, price_cents, rating FROM products
        WHERE is_active = 1 ORDER BY sold_count DESC LIMIT 5`
    )
    .all() as { name: string; brand: string; sold_count: number; price_cents: number; rating: number }[];

  const recentOrders = db
    .prepare(
      `SELECT order_number, customer_name, total_cents, status, created_at, payment_method
         FROM orders ORDER BY created_at DESC, id DESC LIMIT 8`
    )
    .all() as {
    order_number: string;
    customer_name: string;
    total_cents: number;
    status: string;
    created_at: string;
    payment_method: string;
  }[];

  const lowStock = db
    .prepare(
      `SELECT id, slug, name, stock, low_stock_threshold FROM products
        WHERE stock <= low_stock_threshold ORDER BY stock ASC LIMIT 8`
    )
    .all() as { id: number; slug: string; name: string; stock: number; low_stock_threshold: number }[];

  return json({
    totals: {
      products: totals.products,
      activeProducts: totals.active_products,
      orders: totals.orders,
      customers: totals.customers,
      revenueCents: Number(totals.revenue),
      pending: totals.pending,
      delivered: totals.delivered,
      inProgress: totals.in_progress,
      lowStock: totals.low_stock,
      outOfStock: totals.out_of_stock,
      reviews: totals.reviews,
      subscribers: totals.subscribers,
    },
    sales,
    statusDistribution: statusRows.map((r) => ({ status: r.status, count: r.c })),
    topProducts: topProducts.map((p) => ({
      name: p.name,
      brand: p.brand,
      sold: p.sold_count,
      priceCents: p.price_cents,
      rating: p.rating,
    })),
    recentOrders: recentOrders.map((o) => ({
      orderNumber: o.order_number,
      customerName: o.customer_name,
      totalCents: o.total_cents,
      status: o.status,
      createdAt: formatDateTime(o.created_at),
      paymentMethod: o.payment_method,
    })),
    lowStock: lowStock.map((p) => ({ id: p.id, slug: p.slug, name: p.name, stock: p.stock, low_stock_threshold: p.low_stock_threshold })),
  });
}
