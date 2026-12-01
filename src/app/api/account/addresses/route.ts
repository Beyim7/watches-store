import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { addressSchema } from "@/lib/validation";

type Row = {
  id: number;
  label: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  postal_code: string | null;
  country: string;
  is_default: number;
};

function mapAddress(r: Row) {
  return {
    id: r.id,
    label: r.label,
    fullName: r.full_name,
    phone: r.phone,
    line1: r.line1,
    line2: r.line2 ?? "",
    city: r.city,
    postalCode: r.postal_code ?? "",
    country: r.country,
    isDefault: !!r.is_default,
  };
}

export async function GET() {
  const session = await getSession();
  if (!session) return err("Sign in required", 401);

  const rows = db
    .prepare("SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC")
    .all(Number(session.sub)) as Row[];

  return json({ items: rows.map(mapAddress) });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return err("Sign in required", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }

  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);

  const userId = Number(session.sub);
  const count = db.prepare("SELECT COUNT(*) AS c FROM addresses WHERE user_id = ?").get(userId) as { c: number };
  const makeDefault = parsed.data.isDefault || count.c === 0;

  const tx = db.transaction(() => {
    if (makeDefault) db.prepare("UPDATE addresses SET is_default = 0 WHERE user_id = ?").run(userId);
    const info = db
      .prepare(
        `INSERT INTO addresses (user_id, label, full_name, phone, line1, line2, city, postal_code, country, is_default)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        userId,
        parsed.data.label,
        parsed.data.fullName,
        parsed.data.phone,
        parsed.data.line1,
        parsed.data.line2 || null,
        parsed.data.city,
        parsed.data.postalCode || null,
        parsed.data.country,
        makeDefault ? 1 : 0
      );
    return Number(info.lastInsertRowid);
  });

  const id = tx();
  const row = db.prepare("SELECT * FROM addresses WHERE id = ?").get(id) as Row;
  return json({ ok: true, address: mapAddress(row) }, { status: 201 });
}
