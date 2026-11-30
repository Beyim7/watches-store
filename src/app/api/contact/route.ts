import { NextRequest } from "next/server";
import db from "@/lib/db";
import { err, json, zodMessage } from "@/lib/http";
import { contactSchema } from "@/lib/validation";
import { notify } from "@/lib/notify";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);

  const { name, email, phone, subject, message } = parsed.data;
  db.prepare(
    "INSERT INTO contact_messages (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)"
  ).run(name, email, phone || null, subject, message);

  notify({
    type: "contact",
    title: `New contact message: ${subject}`,
    body: `${name} <${email}>`,
    link: "/admin/content",
  });

  return json(
    { ok: true, message: "Thank you — our concierge team will reply within one business day." },
    { status: 201 }
  );
}
