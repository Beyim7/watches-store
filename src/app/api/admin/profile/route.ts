import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import db from "@/lib/db";
import { getAdminSession, getSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).max(100).optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) return err("Admin session required", 401);

  const user = db
    .prepare("SELECT id, name, email, phone, avatar_color, created_at FROM users WHERE id = ?")
    .get(Number(session.sub)) as Record<string, unknown> | undefined;
  if (!user) return err("Account not found", 404);

  return json({
    profile: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      avatarColor: user.avatar_color,
      createdAt: String(user.created_at).slice(0, 10),
    },
  });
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
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);
  const d = parsed.data;

  const userId = Number(session.sub);
  const user = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(userId) as
    | { password_hash: string }
    | undefined;
  if (!user) return err("Account not found", 404);

  if (d.name) {
    db.prepare("UPDATE users SET name = ?, updated_at = datetime('now') WHERE id = ?").run(d.name, userId);
  }

  if (d.newPassword) {
    if (!d.currentPassword) return err("Current password is required", 400);
    if (!bcrypt.compareSync(d.currentPassword, user.password_hash))
      return err("Current password is incorrect", 400);
    const hash = bcrypt.hashSync(d.newPassword, 10);
    db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(hash, userId);
  }

  return json({ ok: true });
}
