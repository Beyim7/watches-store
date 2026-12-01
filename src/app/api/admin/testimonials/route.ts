import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { testimonialSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getAdminSession())) return err("Admin session required", 401);
  const rows = db.prepare("SELECT * FROM testimonials ORDER BY sort_order ASC, id ASC").all() as Record<string, unknown>[];
  return json({
    items: rows.map((t) => ({
      id: t.id,
      name: t.name,
      role: t.role,
      quote: t.quote,
      rating: t.rating,
      sortOrder: t.sort_order,
      isActive: !!t.is_active,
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
  const parsed = testimonialSchema.safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);
  const d = parsed.data;

  const info = db
    .prepare(
      "INSERT INTO testimonials (name, role, quote, rating, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .run(d.name, d.role, d.quote, d.rating, d.sortOrder, d.isActive ? 1 : 0);

  return json({ ok: true, id: Number(info.lastInsertRowid) }, { status: 201 });
}
