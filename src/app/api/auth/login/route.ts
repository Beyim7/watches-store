import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import db from "@/lib/db";
import { createSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { loginSchema } from "@/lib/validation";

const bodySchema = loginSchema.extend({ scope: z.enum(["customer", "admin"]).optional() });

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);

  const { email, password, scope } = parsed.data;

  const user = db
    .prepare("SELECT id, email, password_hash, name, role, status FROM users WHERE email = ?")
    .get(email) as
    | { id: number; email: string; password_hash: string; name: string; role: string; status: string }
    | undefined;

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return err("Incorrect email or password", 401);
  }
  if (user.status === "banned") return err("This account has been suspended", 403);
  if (scope === "admin" && user.role !== "admin") {
    return err("Manager access only", 403);
  }

  const token = await createSession({
    sub: String(user.id),
    role: user.role === "admin" ? "admin" : "customer",
    name: user.name,
    email: user.email,
  });

  const res = json({
    ok: true,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
  return res;
}
