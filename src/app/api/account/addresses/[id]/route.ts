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

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return err("Sign in required", 401);
  const { id } = await ctx.params;

  const existing = db
    .prepare("SELECT * FROM addresses WHERE id = ? AND user_id = ?")
    .get(Number(id), Number(session.sub)) as Row | undefined;
  if (!existing) return err("Address not found", 404);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }
  const parsed = addressSchema.partial().safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);
  const d = parsed.data;

  const userId = Number(session.sub);
  const tx = db.transaction(() => {
    if (d.isDefault) {
      db.prepare("UPDATE addresses SET is_default = 0 WHERE user_id = ?").run(userId);
    }
    db.prepare(
      `UPDATE addresses SET label = ?, full_name = ?, phone = ?, line1 = ?, line2 = ?, city = ?,
        postal_code = ?, country = ?, is_default = ?
       WHERE id = ? AND user_id = ?`
    ).run(
      d.label ?? existing.label,
      d.fullName ?? existing.full_name,
      d.phone ?? existing.phone,
      d.line1 ?? existing.line1,
      d.line2 ?? existing.line2,
      d.city ?? existing.city,
      d.postalCode ?? existing.postal_code,
      d.country ?? existing.country,
      d.isDefault ? 1 : existing.is_default,
      Number(id),
      userId
    );
  });
  tx();

  const row = db.prepare("SELECT * FROM addresses WHERE id = ?").get(Number(id)) as Row;
  return json({
    ok: true,
    address: {
      id: row.id,
      label: row.label,
      fullName: row.full_name,
      phone: row.phone,
      line1: row.line1,
      line2: row.line2 ?? "",
      city: row.city,
      postalCode: row.postal_code ?? "",
      country: row.country,
      isDefault: !!row.is_default,
    },
  });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return err("Sign in required", 401);
  const { id } = await ctx.params;

  const existing = db
    .prepare("SELECT id, is_default FROM addresses WHERE id = ? AND user_id = ?")
    .get(Number(id), Number(session.sub)) as { id: number; is_default: number } | undefined;
  if (!existing) return err("Address not found", 404);

  const tx = db.transaction(() => {
    db.prepare("DELETE FROM addresses WHERE id = ?").run(Number(id));
    if (existing.is_default) {
      const next = db
        .prepare("SELECT id FROM addresses WHERE user_id = ? ORDER BY id DESC LIMIT 1")
        .get(Number(session.sub)) as { id: number } | undefined;
      if (next) db.prepare("UPDATE addresses SET is_default = 1 WHERE id = ?").run(next.id);
    }
  });
  tx();

  return json({ ok: true });
}
