import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getSession } from "@/lib/auth";
import { err, json } from "@/lib/http";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) return err("Sign in required", 401);

  const rows = db
    .prepare(
      "SELECT id, type, title, body, link, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50"
    )
    .all(Number(session.sub)) as {
    id: number;
    type: string;
    title: string;
    body: string;
    link: string | null;
    is_read: number;
    created_at: string;
  }[];

  return json({
    items: rows.map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      body: r.body,
      link: r.link,
      isRead: !!r.is_read,
      createdAt: formatDateTime(r.created_at),
    })),
    unread: rows.filter((r) => !r.is_read).length,
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return err("Sign in required", 401);

  let body: { id?: number } = {};
  try {
    body = await req.json();
  } catch {
    /* mark all */
  }

  const userId = Number(session.sub);
  if (body.id) {
    db.prepare("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?").run(
      Number(body.id),
      userId
    );
  } else {
    db.prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ?").run(userId);
  }
  return json({ ok: true });
}
