import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { err, json } from "@/lib/http";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await getAdminSession())) return err("Admin session required", 401);

  const sp = req.nextUrl.searchParams;
  const q = sp.get("q") ?? undefined;
  const page = Math.max(Number(sp.get("page") ?? 1) || 1, 1);
  const limit = Math.min(Number(sp.get("limit") ?? 12) || 12, 100);

  const clauses = ["u.role = 'customer'"];
  const params: unknown[] = [];
  if (q) {
    clauses.push("(u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  const where = `WHERE ${clauses.join(" AND ")}`;

  const total = (db.prepare(`SELECT COUNT(*) AS c FROM users u ${where}`).get(...params) as { c: number }).c;

  const rows = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.status, u.avatar_color, u.created_at,
         (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS order_count,
         (SELECT COALESCE(SUM(o.total_cents), 0) FROM orders o WHERE o.user_id = u.id AND o.status NOT IN ('cancelled','rejected')) AS spend,
         (SELECT MAX(o.created_at) FROM orders o WHERE o.user_id = u.id) AS last_order
       FROM users u ${where}
       ORDER BY u.created_at DESC LIMIT ? OFFSET ?`
    )
    .all(...params, limit, (page - 1) * limit) as Record<string, unknown>[];

  return json({
    items: rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      phone: r.phone,
      status: r.status,
      avatarColor: r.avatar_color,
      joinedAt: formatDate(String(r.created_at)),
      orderCount: r.order_count,
      spendCents: Number(r.spend),
      lastOrder: r.last_order ? formatDate(String(r.last_order)) : null,
    })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
}
