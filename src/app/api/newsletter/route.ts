import { NextRequest } from "next/server";
import { z } from "zod";
import db from "@/lib/db";
import { err, json, zodMessage } from "@/lib/http";
import { newsletterSchema } from "@/lib/validation";
import { notify } from "@/lib/notify";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }

  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);

  const existing = db.prepare("SELECT id FROM newsletter WHERE email = ?").get(parsed.data.email);
  if (existing) return json({ ok: true, message: "You're already on the list." });

  db.prepare("INSERT INTO newsletter (email, source) VALUES (?, ?)").run(
    parsed.data.email,
    "footer"
  );
  notify({
    type: "newsletter",
    title: "New newsletter subscriber",
    body: parsed.data.email,
    link: "/admin/content",
  });

  return json({ ok: true, message: "Welcome to Waleed Watches. Check your inbox for your first privilege." }, { status: 201 });
}
