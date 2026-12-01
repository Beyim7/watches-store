import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { profileSchema } from "@/lib/validation";

export async function GET() {
  const session = await getSession();
  if (!session) return err("Sign in required", 401);

  const user = db
    .prepare("SELECT id, name, email, phone, role, avatar_color, created_at FROM users WHERE id = ?")
    .get(Number(session.sub));
  if (!user) return err("Account not found", 404);
  return json({ user });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return err("Sign in required", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }

  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);

  db.prepare("UPDATE users SET name = ?, phone = ?, updated_at = datetime('now') WHERE id = ?").run(
    parsed.data.name,
    parsed.data.phone || null,
    Number(session.sub)
  );

  return json({ ok: true });
}
