import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { bannerSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getAdminSession())) return err("Admin session required", 401);
  const rows = db.prepare("SELECT * FROM banners ORDER BY sort_order ASC, id DESC").all() as Record<string, unknown>[];
  return json({
    items: rows.map((b) => ({
      id: b.id,
      title: b.title,
      subtitle: b.subtitle,
      imageUrl: b.image_url,
      linkUrl: b.link_url,
      position: b.position,
      sortOrder: b.sort_order,
      isActive: !!b.is_active,
    })),
  });
}

export async function POST(req: NextRequest) {
  if (!(await getAdminSession())) return err("Admin session required", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }
  const parsed = bannerSchema.safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);
  const d = parsed.data;

  const info = db
    .prepare(
      `INSERT INTO banners (title, subtitle, image_url, link_url, position, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(d.title, d.subtitle, d.imageUrl, d.linkUrl, d.position, d.sortOrder, d.isActive ? 1 : 0);

  return json({ ok: true, id: Number(info.lastInsertRowid) }, { status: 201 });
}
