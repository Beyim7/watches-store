import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import db from "@/lib/db";
import { createSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { registerSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);

  const { name, email, password, phone } = parsed.data;

  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) return err("An account with this email already exists", 409);

  const hash = bcrypt.hashSync(password, 10);
  const colors = ["#b08d57", "#8a6d43", "#3f4a5a", "#7a5c6b", "#4d6659"];
  const avatar = colors[Math.floor(Math.random() * colors.length)];

  const info = db
    .prepare(
      "INSERT INTO users (email, password_hash, name, phone, role, avatar_color) VALUES (?, ?, ?, ?, 'customer', ?)"
    )
    .run(email, hash, name, phone || null, avatar);

  const userId = Number(info.lastInsertRowid);
  const token = await createSession({
    sub: String(userId),
    role: "customer",
    name,
    email,
  });

  const res = json(
    { ok: true, user: { id: userId, name, email, role: "customer" } },
    { status: 201 }
  );
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
  return res;
}
