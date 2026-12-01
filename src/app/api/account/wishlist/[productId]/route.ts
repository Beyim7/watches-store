import { NextRequest } from "next/server";
import db from "@/lib/db";
import { getSession } from "@/lib/auth";
import { err, json } from "@/lib/http";

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ productId: string }> }) {
  const session = await getSession();
  if (!session) return err("Sign in required", 401);
  const { productId } = await ctx.params;

  db.prepare("DELETE FROM wishlists WHERE user_id = ? AND product_id = ?").run(
    Number(session.sub),
    Number(productId)
  );
  return json({ ok: true });
}
