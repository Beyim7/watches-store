import { NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { err, json } from "@/lib/http";
import { formatDateTime } from "@/lib/format";
import db from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getAdminSession())) return err("Admin session required", 401);

  const rows = db
    .prepare(
      "SELECT id, type, title, body, link, is_read, created_at FROM notifications WHERE user_id IS NULL ORDER BY created_at DESC LIMIT 60"
    )
    .all() as Record<string, unknown>[];

  return json({
    items: rows.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      link: n.link,
      isRead: !!n.is_read,
      createdAt: formatDateTime(String(n.created_at)),
    })),
    unread: rows.filter((n) => !n.is_read).length,
  });
}

export async function PATCH(req: NextRequest) {
  if (!(await getAdminSession())) return err("Admin session required", 401);

  let body: { id?: number } = {};
  try {
    body = await req.json();
  } catch {
    /* mark all */
  }

  if (body.id) {
    db.prepare("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id IS NULL").run(Number(body.id));
  } else {
    db.prepare("UPDATE notifications SET is_read = 1 WHERE user_id IS NULL").run();
  }
  return json({ ok: true });
}
