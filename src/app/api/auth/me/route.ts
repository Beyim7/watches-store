import { getSession } from "@/lib/auth";
import db from "@/lib/db";
import { json } from "@/lib/http";

export async function GET() {
  const session = await getSession();
  if (!session) return json({ user: null });

  const user = db
    .prepare("SELECT id, name, email, phone, role, status, avatar_color, created_at FROM users WHERE id = ?")
    .get(Number(session.sub));

  return json({ user: user ?? null });
}
