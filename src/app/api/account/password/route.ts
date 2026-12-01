import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import db from "@/lib/db";
import { getSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { passwordSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return err("Sign in required", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }

  const parsed = passwordSchema.safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);

  const user = db
    .prepare("SELECT password_hash FROM users WHERE id = ?")
    .get(Number(session.sub)) as { password_hash: string } | undefined;
  if (!user) return err("Account not found", 404);

  if (!bcrypt.compareSync(parsed.data.currentPassword, user.password_hash)) {
    return err("Current password is incorrect", 400);
  }

  const hash = bcrypt.hashSync(parsed.data.newPassword, 10);
  db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(
    hash,
    Number(session.sub)
  );

  return json({ ok: true, message: "Password updated successfully" });
}
