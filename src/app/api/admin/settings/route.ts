import { NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { err, json, zodMessage } from "@/lib/http";
import { getSettings, setSettings } from "@/lib/settings";
import { settingsSchema } from "@/lib/validation";
import db from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getAdminSession())) return err("Admin session required", 401);

  const settings = getSettings();
  const contactMessages = db
    .prepare("SELECT id, name, email, phone, subject, message, is_read, created_at FROM contact_messages ORDER BY created_at DESC LIMIT 50")
    .all() as Record<string, unknown>[];
  const subscribers = db
    .prepare("SELECT id, email, source, created_at FROM newsletter ORDER BY created_at DESC LIMIT 100")
    .all() as Record<string, unknown>[];

  return json({
    settings,
    contactMessages: contactMessages.map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      phone: m.phone,
      subject: m.subject,
      message: m.message,
      isRead: !!m.is_read,
      createdAt: String(m.created_at).slice(0, 16).replace("T", " "),
    })),
    subscribers: subscribers.map((s) => ({
      id: s.id,
      email: s.email,
      source: s.source,
      createdAt: String(s.created_at).slice(0, 10),
    })),
  });
}

export async function PATCH(req: NextRequest) {
  if (!(await getAdminSession())) return err("Admin session required", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) return err(zodMessage(parsed.error), 400);

  const entries: Record<string, string> = {};
  for (const [k, v] of Object.entries(parsed.data)) {
    if (typeof v === "string") entries[k] = v;
  }
  setSettings(entries);
  return json({ ok: true, settings: getSettings() });
}
